import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Server-action uploads (avatar, chord-sheet photos). Default is 1 MB.
    serverActions: { bodySizeLimit: "4mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
