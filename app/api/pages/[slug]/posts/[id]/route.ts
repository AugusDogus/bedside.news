import { revalidateTag } from "next/cache";
import { Photos } from "@/lib/photos";
import { PostInput } from "@/lib/post-input";
import { Posts } from "@/lib/posts";
import {
  apiError,
  authorize,
  parseId,
  postJson,
  readJson,
} from "@/lib/posts-api";

function notFound(slug: string, rawId: string): Response {
  return apiError(
    404,
    "not_found",
    `No post with id ${rawId} on this page. List posts with GET /api/pages/${slug}/posts to find the right id.`,
  );
}

// GET /api/pages/:slug/posts/:id
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/pages/[slug]/posts/[id]">,
): Promise<Response> {
  const { slug, id: rawId } = await ctx.params;
  const authorized = await authorize(request, slug);
  if (!authorized.ok) return authorized.response;
  const { page } = authorized;
  const id = parseId(rawId);
  const post = id === null ? undefined : await Posts.get(page.id, id);
  return post ? Response.json({ post: postJson(post) }) : notFound(slug, rawId);
}

// PATCH /api/pages/:slug/posts/:id: edit a post. Body: any of { title, body, createdAt }.
// Editing never re-sends notifications.
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/pages/[slug]/posts/[id]">,
): Promise<Response> {
  const { slug, id: rawId } = await ctx.params;
  const authorized = await authorize(request, slug);
  if (!authorized.ok) return authorized.response;
  const { page } = authorized;
  const id = parseId(rawId);
  if (id === null) return notFound(slug, rawId);

  const body = await readJson(request);
  if (!body.ok) return body.response;
  const changes = PostInput.parseUpdate(body.json);
  if (!changes.ok) {
    return apiError(
      422,
      "invalid_input",
      changes.error.message,
      changes.error.field,
    );
  }

  const post = await Posts.update(page.id, id, changes.value);
  if (!post) return notFound(slug, rawId);
  revalidateTag(Posts.tagFor(page.id), { expire: 0 });
  return Response.json({
    post: postJson({ ...post, photos: await Photos.listForPost(id) }),
  });
}

// DELETE /api/pages/:slug/posts/:id (and its photos)
export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/pages/[slug]/posts/[id]">,
): Promise<Response> {
  const { slug, id: rawId } = await ctx.params;
  const authorized = await authorize(request, slug);
  if (!authorized.ok) return authorized.response;
  const { page } = authorized;
  const id = parseId(rawId);
  if (id === null || !(await Posts.remove(page.id, id)))
    return notFound(slug, rawId);
  revalidateTag(Posts.tagFor(page.id), { expire: 0 });
  return new Response(null, { status: 204 });
}
