import { PageApi } from "@/lib/page-api";
import { PinInput } from "@/lib/pin-input";
import {
  apiError,
  authorize,
  failureResponse,
  readJson,
} from "@/lib/posts-api";

// GET /api/pages/:slug/pin: the card pinned above the timeline, or null.
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/pages/[slug]/pin">,
): Promise<Response> {
  const authorized = await authorize(request, (await ctx.params).slug);
  if (!authorized.ok) return authorized.response;
  return Response.json({ pin: await PageApi.getPin(authorized.page) });
}

// PUT /api/pages/:slug/pin: set or replace the pinned card.
// Body: { title, url, subtitle?, postId? (a post id, or null) }
export async function PUT(
  request: Request,
  ctx: RouteContext<"/api/pages/[slug]/pin">,
): Promise<Response> {
  const authorized = await authorize(request, (await ctx.params).slug);
  if (!authorized.ok) return authorized.response;

  const body = await readJson(request);
  if (!body.ok) return body.response;
  const input = PinInput.parseApi(body.json);
  if (!input.ok) {
    return apiError(
      422,
      "invalid_input",
      input.error.message,
      input.error.field,
    );
  }
  const pin = await PageApi.setPin(authorized.page, input.value);
  return pin.ok ? Response.json({ pin: pin.value }) : failureResponse(pin.error);
}

// DELETE /api/pages/:slug/pin: remove the pinned card.
export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/pages/[slug]/pin">,
): Promise<Response> {
  const authorized = await authorize(request, (await ctx.params).slug);
  if (!authorized.ok) return authorized.response;
  return Response.json({ removed: await PageApi.clearPin(authorized.page) });
}
