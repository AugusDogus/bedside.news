import { revalidateTag } from "next/cache";
import { Photos } from "@/lib/photos";
import { Posts } from "@/lib/posts";
import { apiError, authorize, parseId } from "@/lib/posts-api";

// DELETE /api/pages/:slug/posts/:id/photos/:photoId: remove one photo from a post.
export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/pages/[slug]/posts/[id]/photos/[photoId]">,
): Promise<Response> {
  const { slug, id: rawId, photoId: rawPhotoId } = await ctx.params;
  const authorized = await authorize(request, slug);
  if (!authorized.ok) return authorized.response;
  const { page } = authorized;
  const id = parseId(rawId);
  const photoId = parseId(rawPhotoId);
  // Checks the post is on this page before touching its photos.
  const post = id === null ? undefined : await Posts.get(page.id, id);
  if (!post || photoId === null || !(await Photos.remove(post.id, photoId))) {
    return apiError(
      404,
      "not_found",
      `Post ${rawId} has no photo ${rawPhotoId}. GET /api/pages/${slug}/posts/${rawId} lists its photos.`,
    );
  }
  revalidateTag(Posts.tagFor(page.id), { expire: 0 });
  return new Response(null, { status: 204 });
}
