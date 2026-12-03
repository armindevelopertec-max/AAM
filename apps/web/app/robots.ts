import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "https://segtecam.space";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Solo el panel interno (/admin) y la API. Las páginas públicas
        // (/kits, /catalogo, /contacto, /necesidades y /kits/<id>) sí se
        // indexan.
        disallow: [
          "/api/",
          "/login",
          "/admin/",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
