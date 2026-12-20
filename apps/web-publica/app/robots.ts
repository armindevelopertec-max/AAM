import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "https://www.segtecam.space";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // El panel interno es otro dominio (aam.segtecam.space, app
        // separada) y no existe en esta app: solo se bloquea la API.
        // Las páginas públicas (/kits, /catalogo, /contacto,
        // /necesidades y /kits/<id>) sí se indexan.
        disallow: "/api/",
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
