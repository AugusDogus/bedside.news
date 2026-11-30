import type { MetadataRoute } from "next";
import { SiteUrl } from "@/lib/site-url";

// Crawlers may fetch everything people can open, so they see each page's own
// noindex (app/[slug]/layout.tsx); blocking those addresses here would let a
// bare link still be listed. The API is never useful to them.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: SiteUrl.absolute("/sitemap.xml"),
  };
}
