import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { trackServerEvent } from "@/lib/analytics";
import { PostInput } from "@/lib/post-input";
import { Posts } from "@/lib/posts";
import { Photos, type NewPhoto } from "@/lib/photos";
import {
  apiError,
  checkApiToken,
  isMultipart,
  postJson,
  readForm,
  readJson,
} from "@/lib/posts-api";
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

// Reads a create request: a JSON body, or multipart/form-data with that JSON
// in a "post" field plus "photo" files and optional "alt" texts in order.
async function readCreate(
  request: Request,
): Promise<
  { ok: true; json: unknown; photos: NewPhoto[] } | { ok: false; response: Response }
> {
  if (!isMultipart(request)) {
    const body = await readJson(request);
    return body.ok ? { ...body, photos: [] } : body;
  }
  const form = await readForm(request);
  if (!form.ok) return form;
  const post = form.form.get("post");
  let json: unknown;
  try {
    json = typeof post === "string" ? JSON.parse(post) : undefined;
  } catch {
    json = undefined;
  }
  if (json === undefined) {
    return {
      ok: false,
      response: apiError(
        400,
        "invalid_json",
        'Put the post\'s JSON in a "post" field, for example -F \'post={"title":"..."}\'.',
        "post",
      ),
    };
  }
  const photos = await Photos.parseForm(form.form, "photo", "alt");
  if (!photos.ok) {
    return {
      ok: false,
      response: apiError(
        422,
        "invalid_photo",
        photos.error.message,
        photos.error.field === "photos" ? "photo" : "alt",
      ),
    };
  }
  return { ok: true, json, photos: photos.value };
}

// POST /api/posts: create a post.
// Body: { title, body?, createdAt? (ISO with timezone), notify? (default false) },
// or multipart/form-data to attach photos (see readCreate).
export async function POST(request: Request): Promise<Response> {
  const denied = checkApiToken(request);
  if (denied) return denied;

  const body = await readCreate(request);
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
    post = await Posts.create(input.value, body.photos);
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
