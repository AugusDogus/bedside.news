import type { MetadataRoute } from "next";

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
    background_color: "#f7f7f4",
    theme_color: "#f7f7f4",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
