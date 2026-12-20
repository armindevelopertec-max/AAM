#!/bin/bash
# =====================================================
#  AAM - Iniciar todos los servicios (PM2)
#  - Contenedores (PostgreSQL, MongoDB, MinIO)
#  - Cloudflared Tunnel (servicio systemd)
#  - Backend NestJS (pm2, :3001 -> /api/*)
#  - Frontend público (pm2, :3010 -> www) + panel interno (pm2, :3011 -> aam)
#
#  Puertos 3002/3003 (SMIA) y 3004/3005/3006 (SITBT) NO se usan aqui.
#  El mapeo del tunel Cloudflare se documenta en README §3.
# =====================================================
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
API_DIR="$ROOT/apps/api"
PUB_DIR="$ROOT/apps/web-publica"
ADM_DIR="$ROOT/apps/web-admin"

# Puertos de AAM en este servidor (no colisionan con SMIA ni SITBT).
API_PORT=3001
PUB_PORT=3010
ADM_PORT=3011

export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

info()  { echo -e "\e[1;34m[INFO]\e[0m $1"; }
ok()    { echo -e "\e[1;32m[OK]\e[0m   $1"; }
fail()  { echo -e "\e[1;31m[ERROR]\e[0m $1"; exit 1; }
# Recompila si no hay build o si el codigo/fuente es mas nuevo que el BUILD_ID.
need_build() {
    local dir="$1"
    [ -f "$dir/.next/BUILD_ID" ] || return 0
    [ -n "$(find "$dir/app" "$dir/next.config.ts" -type f \
        -newer "$dir/.next/BUILD_ID" -print -quit 2>/dev/null)" ]
}
need_build_api() {
    [ -f "$API_DIR/dist/src/main.js" ] || return 0
    [ -n "$(find "$API_DIR/src" "$API_DIR/prisma" -type f \
        -newer "$API_DIR/dist/src/main.js" -print -quit 2>/dev/null)" ]
}

# --------------------------------------------
# 1) Cloudflared (servicio systemd, arranca en el boot)
# --------------------------------------------
info "Verificando Cloudflared..."
if systemctl is-active --quiet cloudflared-aam.service; then
    ok "Cloudflared ya está corriendo"
else
    info "Iniciando Cloudflared (servicio systemd)..."
    sudo systemctl start cloudflared-aam.service || fail "No se pudo iniciar cloudflared"
    sleep 3
    systemctl is-active --quiet cloudflared-aam.service || fail "cloudflared no quedó activo"
    ok "Cloudflared iniciado"
fi

# --------------------------------------------
# 2) Contenedores
# --------------------------------------------
info "Levantando contenedores..."
cd "$ROOT"
podman-compose up -d 2>&1 | tail -3 || fail "No se pudieron iniciar los contenedores"

for i in $(seq 1 60); do
    bad=0
    for c in saas-pos-db saas-pos-mongo saas-pos-minio; do
        if ! podman ps -q -f name="^${c}$" | grep -q .; then
            bad=1; break
        fi
        h=$(podman inspect --format '{{.State.Health.Status}}' "$c" 2>/dev/null || echo "unknown")
        [ "$h" = "healthy" ] || { bad=1; break; }
    done
    if [ "$bad" -eq 0 ]; then
        ok "Contenedores healthy"
        break
    fi
    [ "$i" = "60" ] && fail "Contenedores no quedaron healthy (revisa: podman ps -a)"
    sleep 2
done

# --------------------------------------------
# 3) Backend - PM2
# --------------------------------------------
info "Preparando backend..."
cd "$API_DIR"
[ -f .env ] || fail "No existe apps/api/.env"

# Cliente Prisma: debe coincidir con el schema (modelos nuevos).
info "Generando cliente Prisma..."
npx prisma generate || fail "Falló prisma generate"

# Migraciones: aplican el schema (columnas, tablas y enums nuevos).
# Si fallan (p. ej. checksum distinto por una migración aplicada a mano en
# el servidor) se avisa pero no se detiene el arranque para no dejar el sitio
# caido; el detalle queda en el log del backend.
info "Aplicando migraciones de base de datos..."
if npx prisma migrate deploy > /tmp/aam-migrate.log 2>&1; then
    tail -3 /tmp/aam-migrate.log
else
    echo -e "\e[1;33m[WARN]  \e[0m No se pudieron aplicar las migraciones. Revisá /tmp/aam-migrate.log"
    tail -10 /tmp/aam-migrate.log
fi

if need_build_api; then
    info "Compilando backend..."
    rm -rf dist   # evita ENOTEMPTY en filesystems con symlinks
    npm run build || fail "Falló el build del backend"
fi

pm2 delete aam-backend 2>/dev/null || true
info "Iniciando aam-backend en pm2 (:${API_PORT})..."
cd "$API_DIR" && PORT="$API_PORT" pm2 start dist/src/main.js --name aam-backend

for i in $(seq 1 120); do
    if curl -sf -o /dev/null "http://localhost:${API_PORT}/public/store" 2>/dev/null; then
        ok "Backend listo"
        break
    fi
    [ "$i" = "120" ] && fail "Backend no respondió a tiempo (revisa: pm2 logs aam-backend)"
    sleep 1
done

# --------------------------------------------
# 4) Frontend público - PM2 (:3010, detrás de www.segtecam.space)
# --------------------------------------------
info "Preparando frontend público..."
cd "$PUB_DIR"

if need_build "$PUB_DIR"; then
    info "Compilando frontend público..."
    npm run build || fail "Falló el build del frontend público"
fi

pm2 delete aam-publica 2>/dev/null || true
info "Iniciando aam-publica en pm2 (:${PUB_PORT})..."
cd "$PUB_DIR" && pm2 start npm --name aam-publica -- start -- -H 0.0.0.0 -p "$PUB_PORT"

for i in $(seq 1 60); do
    if curl -sf -o /dev/null "http://localhost:${PUB_PORT}" 2>/dev/null; then
        ok "Frontend público listo"
        break
    fi
    [ "$i" = "60" ] && fail "Frontend público no respondió a tiempo (revisa: pm2 logs aam-publica)"
    sleep 1
done

# --------------------------------------------
# 5) Panel interno - PM2 (:3011, detrás de aam.segtecam.space)
# --------------------------------------------
info "Preparando panel interno..."
cd "$ADM_DIR"

if need_build "$ADM_DIR"; then
    info "Compilando panel interno..."
    npm run build || fail "Falló el build del panel interno"
fi

pm2 delete aam-admin 2>/dev/null || true
info "Iniciando aam-admin en pm2 (:${ADM_PORT})..."
cd "$ADM_DIR" && pm2 start npm --name aam-admin -- start -- -H 0.0.0.0 -p "$ADM_PORT"

for i in $(seq 1 60); do
    if curl -sf -o /dev/null "http://localhost:${ADM_PORT}/login" 2>/dev/null; then
        ok "Panel interno listo"
        break
    fi
    [ "$i" = "60" ] && fail "Panel interno no respondió a tiempo (revisa: pm2 logs aam-admin)"
    sleep 1
done

pm2 save

echo ""
echo "==================================================="
echo "  AAM INICIADO"
echo "==================================================="
echo "  Pública  : https://www.segtecam.space (:${PUB_PORT})"
echo "  Panel    : https://aam.segtecam.space (:${ADM_PORT})"
echo "  Backend  : http://localhost:${API_PORT}"
echo "==================================================="
echo "  Si el tunel aun apunta a :3000/:3001, actualiza"
echo "  ~/.cloudflared/config.yml segun README §3 y reinicia cloudflared."
echo "==================================================="
pm2 list
