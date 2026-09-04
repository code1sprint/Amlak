import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Pin Turbopack root so it does not mis-resolve `next` and panic into an
  // HMR full-reload loop (seen on /properties/[id] with "Next.js package not found").
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
