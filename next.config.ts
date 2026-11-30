import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      // Room for a post's photos (PHOTO_LIMITS.bytes) plus form overhead,
      // under Vercel's 4.5 MB request limit.
      bodySizeLimit: "4400kb",
    },
  },
  // Browsers and bookmark tools that ask for /favicon.ico without reading the
  // page get the same tab icon the page links to.
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/app-icon/favicon" }];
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
