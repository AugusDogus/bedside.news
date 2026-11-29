import type { MetadataRoute } from "next";
import { AppIcon } from "@/lib/app-icon";
import { PAGE_BACKGROUND } from "@/lib/page-color";

// The product's own manifest. Each page has its own, so it installs as an
// app for that person (app/[slug]/manifest.webmanifest).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Bedside News",
    short_name: "Bedside News",
    description: "One private place for updates on someone you love.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: PAGE_BACKGROUND.light,
    theme_color: PAGE_BACKGROUND.light,
    icons: AppIcon.manifestIcons(""),
  };
}
