import { revalidateTag } from "next/cache";
import { Pins, type Pin } from "@/lib/pins";
import { Posts } from "@/lib/posts";
import { apiError, authorize, readJson } from "@/lib/posts-api";

function pinJson(pin: Pin | null) {
  return (
    pin && {
      title: pin.title,
      subtitle: pin.subtitle,
      url: pin.url,
      postId: pin.postId,
      updatedAt: pin.updatedAt.toISOString(),
    }
  );
}

// GET /api/pages/:slug/pin: the card pinned above the timeline, or null.
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/pages/[slug]/pin">,
): Promise<Response> {
  const authorized = await authorize(request, (await ctx.params).slug);
  if (!authorized.ok) return authorized.response;
  const { page } = authorized;
  return Response.json({ pin: pinJson(await Pins.get(page.id)) });
}

// PUT /api/pages/:slug/pin: set or replace the pinned card.
// Body: { title, url, subtitle?, postId? (a post id, or null) }
export async function PUT(
  request: Request,
  ctx: RouteContext<"/api/pages/[slug]/pin">,
): Promise<Response> {
  const authorized = await authorize(request, (await ctx.params).slug);
  if (!authorized.ok) return authorized.response;
  const { page } = authorized;

  const body = await readJson(request);
  if (!body.ok) return body.response;
  const input = Pins.parseApi(body.json);
  if (!input.ok) {
    return apiError(
      422,
      "invalid_input",
      input.error.message,
      input.error.field,
    );
  }
  if (
    input.value.postId !== null &&
    !(await Posts.get(page.id, input.value.postId))
  ) {
    return apiError(
      422,
      "invalid_input",
      `No post with id ${input.value.postId} on this page. List posts with GET /api/pages/${page.slug}/posts to find the right id.`,
      "postId",
    );
  }

  let pin;
  try {
    pin = await Pins.set(page.id, input.value);
  } catch (error) {
    console.error(
      `PUT /api/pages/${page.slug}/pin: writing pin to Turso failed`,
      error,
    );
    return apiError(
      500,
      "save_failed",
      "The pinned card couldn't be saved, so nothing changed. Try again in a moment.",
    );
  }
  revalidateTag(Pins.tagFor(page.id), { expire: 0 });
  return Response.json({ pin: pinJson(pin) });
}

// DELETE /api/pages/:slug/pin: remove the pinned card.
export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/pages/[slug]/pin">,
): Promise<Response> {
  const authorized = await authorize(request, (await ctx.params).slug);
  if (!authorized.ok) return authorized.response;
  const { page } = authorized;
  const removed = await Pins.clear(page.id);
  revalidateTag(Pins.tagFor(page.id), { expire: 0 });
  return Response.json({ removed });
}
