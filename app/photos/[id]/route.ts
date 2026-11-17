import { Photos } from "@/lib/photos";
import { parseId } from "@/lib/posts-api";

// GET /photos/:id: a post's photo. Behind the site password (see proxy.ts).
// A photo never changes once saved, so browsers may keep it for good.
export async function GET(
  _request: Request,
  ctx: RouteContext<"/photos/[id]">,
): Promise<Response> {
  const { id: rawId } = await ctx.params;
  const id = parseId(rawId);
  const image = id === null ? undefined : await Photos.getImage(id);
  if (!image) {
    return new Response("This photo doesn't exist or was removed.", {
      status: 404,
    });
  }
  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
