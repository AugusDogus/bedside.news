import { Pages } from "@/lib/pages";
import { Photos } from "@/lib/photos";
import { parseId } from "@/lib/posts-api";
import { Viewer } from "@/lib/viewer";

const NOT_FOUND = "This photo doesn't exist or was removed.";

// GET /photos/:id: a post's photo, for people who can read its page. Anyone
// else gets the same 404 as a missing photo, so ids reveal nothing.
// A photo never changes once saved, so browsers may keep it for good.
export async function GET(
  _request: Request,
  ctx: RouteContext<"/photos/[id]">,
): Promise<Response> {
  const { id: rawId } = await ctx.params;
  const id = parseId(rawId);
  const image = id === null ? undefined : await Photos.getImage(id);
  const page = image ? await Pages.byId(image.pageId) : null;
  if (!image || !page || !Viewer.canRead(await Viewer.of(page))) {
    return new Response(NOT_FOUND, { status: 404 });
  }
  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
