import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "https://segtecam.space";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Solo el panel interno y la API. Las páginas públicas de kit
        // (/kits/<id>) sí se indexan: viven bajo /kits y el robots.txt
        // estándar no permite bloquear un prefijo sin bloquearlas.
        disallow: [
          "/api/",
          "/login",
          "/dashboard",
          "/pos",
          "/sales",
          "/quotes",
          "/products",
          "/catalogo",
          "/users",
          "/auditoria",
          "/seguimiento",
          "/solicitudes",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
