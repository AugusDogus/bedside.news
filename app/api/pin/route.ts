import { revalidateTag } from "next/cache";
import { Pins, type Pin } from "@/lib/pins";
import { Posts } from "@/lib/posts";
import { apiError, checkApiToken, readJson } from "@/lib/posts-api";

function pinJson(pin: Pin | null) {
  return pin && {
    title: pin.title,
    subtitle: pin.subtitle,
    url: pin.url,
    postId: pin.postId,
    updatedAt: pin.updatedAt.toISOString(),
  };
}

// GET /api/pin: the card pinned above the timeline, or null.
export async function GET(request: Request): Promise<Response> {
  const denied = checkApiToken(request);
  if (denied) return denied;
  return Response.json({ pin: pinJson(await Pins.get()) });
}

// PUT /api/pin: set or replace the pinned card.
// Body: { title, url, subtitle?, postId? (a post id, or null) }
export async function PUT(request: Request): Promise<Response> {
  const denied = checkApiToken(request);
  if (denied) return denied;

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
  if (input.value.postId !== null && !(await Posts.get(input.value.postId))) {
    return apiError(
      422,
      "invalid_input",
      `No post with id ${input.value.postId}. List posts with GET /api/posts to find the right id.`,
      "postId",
    );
  }

  let pin;
  try {
    pin = await Pins.set(input.value);
  } catch (error) {
    console.error("PUT /api/pin: writing pin to Turso failed", error);
    return apiError(
      500,
      "save_failed",
      "The pinned card couldn't be saved, so nothing changed. Try again in a moment.",
    );
  }
  revalidateTag(Pins.tag, { expire: 0 });
  return Response.json({ pin: pinJson(pin) });
}

// DELETE /api/pin: remove the pinned card.
export async function DELETE(request: Request): Promise<Response> {
  const denied = checkApiToken(request);
  if (denied) return denied;
  const removed = await Pins.clear();
  revalidateTag(Pins.tag, { expire: 0 });
  return Response.json({ removed });
}
