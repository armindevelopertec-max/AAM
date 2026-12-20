# web-publica — Sitio público SEGTECAM

Next.js 16 (App Router). Es **solo** la web pública: inicio, catálogo técnico,
kits, necesidades, configurador y contacto. El panel interno vive en
`apps/web-admin` (otro dominio) — acá no hay login ni rutas `/admin`.

| Entorno | URL / puerto |
|---|---|
| Dev | http://localhost:3000 (`npm run dev`) |
| Producción | https://www.segtecam.space — detrás del túnel, puerto interno **3003** (`./iniciar.sh`) |

- La API se consume por la ruta relativa `/api`, reescrita a
  `http://localhost:3002` en `next.config.ts` (nunca exponer la API directo).
- SSR/Server Components llaman a la API vía `SERVER_API_URL`
  (`app/lib/api.ts`, default `http://127.0.0.1:3002`).
- `app/lib/api.ts` y `app/lib/auth.ts` están **duplicados** en `apps/web-admin`
  (fueron un solo archivo cuando ambas zonas convivían en una app): si tocás
  tipos o helpers compartidos, hay que aplicar el cambio en las dos apps.
  Fase siguiente ideal: moverlos a un paquete compartido.
- SEO: `app/robots.ts` + `app/sitemap.ts` solo indexan este dominio
  (`https://www.segtecam.space`, o `NEXT_PUBLIC_SITE_URL`).

> Ojo: esta app usa Next.js 16 con cambios respecto a versiones anteriores.
> Antes de escribir código, leer la guía en `node_modules/next/dist/docs/`
> (ver `AGENTS.md`).
