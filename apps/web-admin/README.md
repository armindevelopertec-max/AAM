# web-admin — Panel interno AAM

Next.js 16 (App Router). Es **solo** el panel privado: login, POS, productos,
ventas, cotizaciones, kits, catálogo/scraping, solicitudes, seguimiento,
auditoría y usuarios. La web pública vive en `apps/web-publica` (www).

| Entorno | URL / puerto |
|---|---|
| Dev | http://localhost:3001 (`npm run dev`) |
| Producción | https://aam.segtecam.space — detrás del túnel, puerto interno **3004** (`./iniciar.sh`) |

- La raíz `/` redirige a `/admin/dashboard`; sin sesión, `AppShell` rebota a
  `/login`. La seguridad real es el JWT en la API (`JwtAuthGuard`): sin token
  la API responde 401 aunque se fuerce la URL.
- La API se consume por la ruta relativa `/api`, reescrita a
  `http://localhost:3002` en `next.config.ts`.
- `app/lib/api.ts` y `app/lib/auth.ts` están **duplicados** en
  `apps/web-publica` (fueron un solo archivo cuando ambas zonas convivían en
  una app): si tocás tipos o helpers compartidos, hay que aplicar el cambio en
  las dos apps. Fase siguiente ideal: moverlos a un paquete compartido.
- SEO desactivado a propósito: `robots` noindex en `app/layout.tsx` y
  `app/robots.ts` bloquea todo.

> Ojo: esta app usa Next.js 16 con cambios respecto a versiones anteriores.
> Antes de escribir código, leer la guía en `node_modules/next/dist/docs/`
> (ver `AGENTS.md`).
