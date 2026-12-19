#!/bin/bash
# =====================================================
#  AAM - Desarrollo local (laptop)
#  - Contenedores (PostgreSQL, MongoDB, MinIO)
#  - Backend NestJS  con recarga en caliente  (:3002)
#  - Frontend público Next.js (:3000) + panel interno Next.js (:3002)
#
#  NO toca Cloudflared ni pm2: eso es de produccion (./iniciar.sh)
#
#  Uso:
#    ./iniciar-dev.sh          levanta todo
#    Ctrl+C                    detiene API y web (contenedores quedan arriba)
#    ./apagar.sh               detiene todo
# =====================================================
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
API_DIR="$ROOT/apps/api"
PUB_DIR="$ROOT/apps/web-publica"
ADM_DIR="$ROOT/apps/web-admin"
LOG_DIR="$ROOT/.logs"

export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

info()  { echo -e "\e[1;34m[INFO]\e[0m $1"; }
ok()    { echo -e "\e[1;32m[OK]\e[0m   $1"; }
fail()  { echo -e "\e[1;31m[ERROR]\e[0m $1"; exit 1; }

mkdir -p "$LOG_DIR"

API_PID=""
PUB_PID=""
ADM_PID=""

# --------------------------------------------
# Ctrl+C -> detener API y web
# --------------------------------------------
cleanup() {
    echo ""
    info "Deteniendo API y web..."
    [ -n "$API_PID" ] && kill "$API_PID" 2>/dev/null || true
    [ -n "$PUB_PID" ] && kill "$PUB_PID" 2>/dev/null || true
    [ -n "$ADM_PID" ] && kill "$ADM_PID" 2>/dev/null || true
    wait 2>/dev/null || true
    ok "Desarrollo detenido (contenedores siguen arriba)"
}
trap cleanup INT TERM

# --------------------------------------------
# 1) Contenedores
# --------------------------------------------
info "Comprobando contenedores..."
cd "$ROOT"

CONTAINERS="saas-pos-db saas-pos-mongo saas-pos-minio"
ALL_HEALTHY=1

for c in $CONTAINERS; do
    if ! podman ps -q -f name="^${c}$" | grep -q .; then
        ALL_HEALTHY=0
        break
    fi
    H=$(podman inspect --format '{{.State.Health.Status}}' "$c" 2>/dev/null || echo "unknown")
    if [ "$H" != "healthy" ]; then
        ALL_HEALTHY=0
        break
    fi
done

if [ "$ALL_HEALTHY" -eq 1 ]; then
    ok "Contenedores ya están arriba y healthy"
else
    info "Levantando contenedores..."
    podman-compose up -d 2>&1 | tail -3 || fail "No se pudieron iniciar los contenedores"

    for i in $(seq 1 60); do
        bad=0
        for c in $CONTAINERS; do
            if ! podman ps -q -f name="^${c}$" | grep -q .; then
                bad=1; break
            fi
            H=$(podman inspect --format '{{.State.Health.Status}}' "$c" 2>/dev/null || echo "unknown")
            if [ "$H" != "healthy" ]; then
                bad=1; break
            fi
        done
        if [ "$bad" -eq 0 ]; then
            ok "Contenedores healthy"
            break
        fi
        [ "$i" = "60" ] && fail "Contenedores no quedaron healthy"
        sleep 2
    done
fi

# --------------------------------------------
# 2) Verificaciones previas
# --------------------------------------------
[ -f "$API_DIR/.env" ] || fail "No existe apps/api/.env (ver README §2.1)"
[ -d "$API_DIR/node_modules" ] || fail "Falta node_modules en apps/api  -> cd apps/api && npm install"
[ -d "$PUB_DIR/node_modules" ]  || fail "Falta node_modules en apps/web-publica  -> cd apps/web-publica && npm install"
[ -d "$ADM_DIR/node_modules" ]  || fail "Falta node_modules en apps/web-admin  -> cd apps/web-admin && npm install"

# Cliente Prisma (si nunca se generó)
if [ ! -d "$API_DIR/node_modules/.prisma" ]; then
    info "Generando cliente Prisma..."
    (cd "$API_DIR" && npx prisma generate) || fail "Falló prisma generate"
fi

# --------------------------------------------
# 3) Backend - dev con recarga (log: .logs/api.log)
# --------------------------------------------
if curl -sf -o /dev/null http://localhost:3002 2>/dev/null; then
    info "Ya hay algo corriendo en :3002, se omite el backend"
else
    info "Iniciando backend (npm run start:dev)..."
    (cd "$API_DIR" && npm run start:dev > "$LOG_DIR/api.log" 2>&1) &
    API_PID=$!

    info "Esperando backend en :3002 ..."
    for i in $(seq 1 60); do
        if curl -sf -o /dev/null http://localhost:3002/public/store 2>/dev/null; then
            ok "Backend listo en http://localhost:3002"
            break
        fi
        [ "$i" = "60" ] && fail "Backend no respondió. Revisa: tail -f .logs/api.log"
        sleep 1
    done
fi

# --------------------------------------------
# 4) Frontend público - dev con hot reload (log: .logs/web-publica.log)
# --------------------------------------------
if curl -sf -o /dev/null http://localhost:3000 2>/dev/null; then
    info "Ya hay algo corriendo en :3000, se omite el frontend público"
else
    info "Iniciando frontend público (npm run dev)..."
    (cd "$PUB_DIR" && npm run dev > "$LOG_DIR/web-publica.log" 2>&1) &
    PUB_PID=$!

    info "Esperando frontend público en :3000 ..."
    for i in $(seq 1 60); do
        if curl -sf -o /dev/null http://localhost:3000 2>/dev/null; then
            ok "Frontend público listo en http://localhost:3000"
            break
        fi
        [ "$i" = "60" ] && fail "Frontend público no respondió. Revisa: tail -f .logs/web-publica.log"
        sleep 1
    done
fi

# --------------------------------------------
# 5) Panel interno - dev con hot reload (log: .logs/web-admin.log)
# --------------------------------------------
if curl -sf -o /dev/null http://localhost:3001 2>/dev/null; then
    info "Ya hay algo corriendo en :3001, se omite el panel interno"
else
    info "Iniciando panel interno (npm run dev)..."
    (cd "$ADM_DIR" && npm run dev > "$LOG_DIR/web-admin.log" 2>&1) &
    ADM_PID=$!

    info "Esperando panel interno en :3001 ..."
    for i in $(seq 1 60); do
        if curl -sf -o /dev/null http://localhost:3001/login 2>/dev/null; then
            ok "Panel interno listo en http://localhost:3001"
            break
        fi
        [ "$i" = "60" ] && fail "Panel interno no respondió. Revisa: tail -f .logs/web-admin.log"
        sleep 1
    done
fi

echo ""
echo "==================================================="
echo "  AAM DEV - modo desarrollo"
echo "==================================================="
echo "  Pública: http://localhost:3000"
echo "  Panel  : http://localhost:3001"
echo "  API    : http://localhost:3002"
echo "  Logs   : tail -f .logs/api.log .logs/web-publica.log .logs/web-admin.log"
echo "  Parar  : Ctrl+C (contenedores quedan arriba)"
echo "==================================================="
echo ""

# Esperar hasta que el usuario pulse Ctrl+C
wait
