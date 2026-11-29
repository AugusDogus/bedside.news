import type { MetadataRoute } from "next";
import { Pages } from "@/lib/pages";

// Makes a page installable as its own Home Screen app, which iPhones require
// before they allow push notifications. Browsers fetch it without cookies, so
// it holds only the page's name and title.
export async function GET(
  _request: Request,
  ctx: RouteContext<"/[slug]/manifest.webmanifest">,
): Promise<Response> {
  const page = await Pages.find((await ctx.params).slug);
  if (page === null) {
    return new Response("There's no page at this address.", { status: 404 });
  }
  const root = `/${page.slug}`;
  const manifest: MetadataRoute.Manifest = {
    id: root,
    name: page.title,
    short_name: page.name,
    description: `Updates on how ${page.name} is doing.`,
    start_url: root,
    scope: root,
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
  return Response.json(manifest, {
    headers: { "Content-Type": "application/manifest+json" },
  });
}
