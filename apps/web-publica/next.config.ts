import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["segtecam.space", "www.segtecam.space", "*.segtecam.space"],
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        // Produccion: API en :3001 (3002/3003 pertenecen a SMIA).
        // Desarrollo: API en :3002. Se puede forzar con API_UPSTREAM.
        destination: `${process.env.API_UPSTREAM ?? (process.env.NODE_ENV === "development" ? "http://localhost:3002" : "http://localhost:3001")}/:path*`,
      },
    ];
  },
};

export default nextConfig;
