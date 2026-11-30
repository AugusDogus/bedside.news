import type { MetadataRoute } from "next";
import { SiteUrl } from "@/lib/site-url";

// Only the product's public pages. People's pages are private and never listed.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/terms", "/privacy"].map((path) => ({
    url: SiteUrl.absolute(path),
  }));
}
