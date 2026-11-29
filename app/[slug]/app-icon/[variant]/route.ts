import { AppIcon } from "@/lib/app-icon";
import { Pages } from "@/lib/pages";

// A page's Home Screen and notification icon, in the page's color. Fetched
// without cookies, so it shows nothing but the color.
export async function GET(
  _request: Request,
  ctx: RouteContext<"/[slug]/app-icon/[variant]">,
): Promise<Response> {
  const { slug, variant: rawVariant } = await ctx.params;
  const variant = AppIcon.parseVariant(rawVariant);
  const page = await Pages.find(slug);
  if (variant === null || page === null) {
    return new Response("There's no icon at this address.", { status: 404 });
  }
  return AppIcon.response(variant, page.color);
}
