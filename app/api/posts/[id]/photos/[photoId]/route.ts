import { revalidateTag } from "next/cache";
import { Photos } from "@/lib/photos";
import { Posts } from "@/lib/posts";
import { apiError, checkApiToken, parseId } from "@/lib/posts-api";

// DELETE /api/posts/:id/photos/:photoId: remove one photo from a post.
export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/posts/[id]/photos/[photoId]">,
): Promise<Response> {
  const denied = checkApiToken(request);
  if (denied) return denied;
  const { id: rawId, photoId: rawPhotoId } = await ctx.params;
  const id = parseId(rawId);
  const photoId = parseId(rawPhotoId);
  if (id === null || photoId === null || !(await Photos.remove(id, photoId))) {
    return apiError(
      404,
      "not_found",
      `Post ${rawId} has no photo ${rawPhotoId}. GET /api/posts/${rawId} lists its photos.`,
    );
  }
  revalidateTag(Posts.tag, { expire: 0 });
  return new Response(null, { status: 204 });
}
