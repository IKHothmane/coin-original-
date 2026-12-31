import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
};

export default function config(phase: string): NextConfig {
  // En developpement, /api est relaye vers le Worker local (npm run dev:api).
  // L'export statique ne prend pas en charge les rewrites : il reste reserve au build.
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return {
      ...nextConfig,
      // Autorise l'acces par l'adresse IP du PC (telephone sur le meme Wi-Fi).
      allowedDevOrigins: Object.values(networkInterfaces())
        .flat()
        .filter((net) => net?.family === "IPv4" && !net.internal)
        .map((net) => net!.address),
      async rewrites() {
        return [{ source: "/api/:path*", destination: "http://127.0.0.1:8787/api/:path*" }];
      },
    };
  }
  return { ...nextConfig, output: "export" };
}
