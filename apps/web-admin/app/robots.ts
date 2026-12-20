import type { MetadataRoute } from "next";

// Panel interno (aam.segtecam.space): nada indexable, incluido /login y /admin.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        disallow: "/",
      },
    ],
  };
}
