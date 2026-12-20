import type { MetadataRoute } from "next";
import { SERVER_API_URL } from "./lib/api";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "https://www.segtecam.space";

/**
 * Sitemap del sitio público: la portada, los kits publicados y el catálogo
 * técnico. Las rutas privadas del panel no se incluyen.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/necesidades`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/kits`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/catalogo`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/contacto`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  try {
    const res = await fetch(`${SERVER_API_URL}/public/kits`, {
      cache: "no-store",
    });
    if (res.ok) {
      const kits = (await res.json()) as Array<{ id: string; updatedAt?: string }>;
      for (const kit of kits) {
        entries.push({
          url: `${SITE_URL}/kits/${kit.id}`,
          lastModified: kit.updatedAt ? new Date(kit.updatedAt) : now,
          changeFrequency: "monthly",
          priority: 0.7,
        });
      }
    }
  } catch {
    // Si la API no responde, el sitemap se genera solo con la portada.
  }

  return entries;
}
