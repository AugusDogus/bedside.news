import { PageApi } from "@/lib/page-api";
import { PostInput } from "@/lib/post-input";
import {
  apiError,
  authorize,
  failureResponse,
  parseId,
  readJson,
} from "@/lib/posts-api";

function notFound(rawId: string): Response {
  return apiError(
    404,
    "not_found",
    `No post with id ${rawId} on this page. List the page's posts to find the right id.`,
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
  const id = parseId(rawId);
  if (id === null) return notFound(rawId);
  const post = await PageApi.getPost(authorized.page, id);
  return post.ok
    ? Response.json({ post: post.value })
    : failureResponse(post.error);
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
  const id = parseId(rawId);
  if (id === null) return notFound(rawId);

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
  const post = await PageApi.updatePost(authorized.page, id, changes.value);
  return post.ok
    ? Response.json({ post: post.value })
    : failureResponse(post.error);
}

// DELETE /api/pages/:slug/posts/:id (and its photos)
export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/pages/[slug]/posts/[id]">,
): Promise<Response> {
  const { slug, id: rawId } = await ctx.params;
  const authorized = await authorize(request, slug);
  if (!authorized.ok) return authorized.response;
  const id = parseId(rawId);
  if (id === null) return notFound(rawId);
  const removed = await PageApi.deletePost(authorized.page, id);
  return removed.ok
    ? new Response(null, { status: 204 })
    : failureResponse(removed.error);
}
