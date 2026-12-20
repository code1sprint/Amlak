import type { NextConfig } from "next";
import path from "path";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
let apiHostname = "localhost";
try {
  apiHostname = new URL(apiUrl).hostname;
} catch {
  /* keep localhost */
}

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      // IndexNow ownership file at site root (must not go through /api → backend).
      {
        source: "/:key.txt",
        destination: "/indexnow-key/:key",
      },
      {
        source: "/uploads/:path*",
        destination: `${apiUrl.replace(/\/$/, "")}/uploads/:path*`,
      },
      {
        source: "/api/:path*",
        destination: `${apiUrl.replace(/\/$/, "")}/api/:path*`,
      },
      {
        source: "/health",
        destination: `${apiUrl.replace(/\/$/, "")}/health`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate, max-age=0",
          },
          {
            key: "Pragma",
            value: "no-cache",
          },
          {
            key: "Expires",
            value: "0",
          },
        ],
      },
      {
        source: "/manifest.webmanifest",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate, max-age=0",
          },
        ],
      },
      {
        source: "/api/version",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate, max-age=0",
          },
        ],
      },
      {
        source: "/audio/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  // Required for the production Docker image (copies `.next/standalone`).
  output: "standalone",
  // Pin Turbopack root so it does not mis-resolve `next` and panic into an
  // HMR full-reload loop (seen on /properties/[id] with "Next.js package not found").
  turbopack: {
    root: path.resolve(__dirname),
  },
  images: {
    // Cache-busted public logos use ?v=…; Next requires an explicit localPatterns
    // entry that omits `search` (empty search = no query strings allowed).
    localPatterns: [
      { pathname: "/images/**" },
      { pathname: "/**", search: "" },
    ],
    remotePatterns: [
      {
        protocol: "http",
        hostname: apiHostname,
        pathname: "/uploads/**",
      },
      {
        protocol: "https",
        hostname: apiHostname,
        pathname: "/uploads/**",
      },
    ],
  },
};

export default nextConfig;
