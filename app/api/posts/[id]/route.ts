import { revalidateTag } from "next/cache";
import { Photos } from "@/lib/photos";
import { PostInput } from "@/lib/post-input";
import { Posts } from "@/lib/posts";
import {
  apiError,
  checkApiToken,
  parseId,
  postJson,
  readJson,
} from "@/lib/posts-api";

function notFound(rawId: string): Response {
  return apiError(
    404,
    "not_found",
    `No post with id ${rawId}. List posts with GET /api/posts to find the right id.`,
  );
}

// GET /api/posts/:id
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/posts/[id]">,
): Promise<Response> {
  const denied = checkApiToken(request);
  if (denied) return denied;
  const { id: rawId } = await ctx.params;
  const id = parseId(rawId);
  const post = id === null ? undefined : await Posts.get(id);
  return post ? Response.json({ post: postJson(post) }) : notFound(rawId);
}

// PATCH /api/posts/:id: edit a post. Body: any of { title, body, createdAt }.
// Editing never re-sends notifications.
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/posts/[id]">,
): Promise<Response> {
  const denied = checkApiToken(request);
  if (denied) return denied;
  const { id: rawId } = await ctx.params;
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

  const post = await Posts.update(id, changes.value);
  if (!post) return notFound(rawId);
  revalidateTag(Posts.tag, { expire: 0 });
  return Response.json({
    post: postJson({ ...post, photos: await Photos.listForPost(id) }),
  });
}

// DELETE /api/posts/:id (and its photos)
export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/posts/[id]">,
): Promise<Response> {
  const denied = checkApiToken(request);
  if (denied) return denied;
  const { id: rawId } = await ctx.params;
  const id = parseId(rawId);
  if (id === null || !(await Posts.remove(id))) return notFound(rawId);
  revalidateTag(Posts.tag, { expire: 0 });
  return new Response(null, { status: 204 });
}
