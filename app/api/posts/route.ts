import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { trackServerEvent } from "@/lib/analytics";
import { PostInput } from "@/lib/post-input";
import { Posts } from "@/lib/posts";
import { apiError, checkApiToken, postJson, readJson } from "@/lib/posts-api";
import { Push } from "@/lib/push";
import { Sms } from "@/lib/sms";
import { Subscribers } from "@/lib/subscribers";

// GET /api/posts: every post, newest first, with ids for editing.
export async function GET(request: Request): Promise<Response> {
  const denied = checkApiToken(request);
  if (denied) return denied;
  const posts = await Posts.listNewestFirst();
  return Response.json({ posts: posts.map(postJson) });
}

// POST /api/posts: create a post.
// Body: { title, body?, createdAt? (ISO with timezone), notify? (default false) }
export async function POST(request: Request): Promise<Response> {
  const denied = checkApiToken(request);
  if (denied) return denied;

  const body = await readJson(request);
  if (!body.ok) return body.response;
  const input = PostInput.parseCreate(body.json);
  if (!input.ok) {
    return apiError(
      422,
      "invalid_input",
      input.error.message,
      input.error.field,
    );
  }

  let post;
  try {
    post = await Posts.create(input.value);
  } catch (error) {
    console.error("POST /api/posts: inserting post into Turso failed", error);
    return apiError(
      500,
      "save_failed",
      "The post couldn't be saved, so nothing was published. Try again in a moment.",
    );
  }

  // Expire immediately so the next page load shows the new post.
  revalidateTag(Posts.tag, { expire: 0 });
  await trackServerEvent("Post published", {
    notify: input.value.notify,
    via: "api",
  });
  if (input.value.notify) {
    const title = post.title;
    after(() =>
      Promise.all([
        Push.isEnabled() ? Push.notifyNewUpdate(title) : null,
        Sms.isEnabled() ? Subscribers.notifyNewUpdate(title) : null,
      ]),
    );
  }
  return Response.json(
    { post: postJson(post), notified: input.value.notify },
    { status: 201 },
  );
}
