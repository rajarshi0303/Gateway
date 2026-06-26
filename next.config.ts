import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Keep Turbopack inside the frontend project.
  // This prevents it from scanning the sibling Backend folder.
  turbopack: {
    root: projectRoot,
  },

  // Optional: Explicitly disable the dev filesystem cache.
  // This only affects `npm run dev` and has no effect in production.
  experimental: {
    turbopackFileSystemCacheForDev: false,
  },
};

export default nextConfig;
