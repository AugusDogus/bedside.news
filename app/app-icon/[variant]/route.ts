import { AppIcon } from "@/lib/app-icon";
import { PageColor } from "@/lib/page-color";

// Bedside News's own app icon, in the product's accent color.
export async function GET(
  _request: Request,
  ctx: RouteContext<"/app-icon/[variant]">,
): Promise<Response> {
  const variant = AppIcon.parseVariant((await ctx.params).variant);
  if (variant === null) {
    return new Response("There's no icon at this address.", { status: 404 });
  }
  return AppIcon.response(variant, PageColor.default);
}
