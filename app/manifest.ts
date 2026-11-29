import type { MetadataRoute } from "next";

// Makes the site installable as an app, which iPhones require before they
// allow push notifications. Browsers fetch it without cookies, so it must
// not depend on who is signed in.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "John's Health Updates",
    short_name: "John",
    description: "Health updates for John.",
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
