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
  // On every response. The CSP only stops other sites from framing pages
  // (clickjacking); it sets no other policy, so nothing else is blocked.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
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
