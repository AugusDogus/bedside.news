import type { MetadataRoute } from "next";
import { AppIcon } from "@/lib/app-icon";
import { PAGE_BACKGROUND, PageColor } from "@/lib/page-color";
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
    background_color: PAGE_BACKGROUND.light,
    // The browser's bar around the installed app takes the page's color.
    theme_color: PageColor.spec(page.color).light.deep,
    icons: AppIcon.manifestIcons(root),
  };
  return Response.json(manifest, {
    headers: { "Content-Type": "application/manifest+json" },
  });
}
