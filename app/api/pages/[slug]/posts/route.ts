import { PageApi } from "@/lib/page-api";
import { Photos, type NewPhoto } from "@/lib/photos";
import { PostInput } from "@/lib/post-input";
import {
  apiError,
  authorize,
  failureResponse,
  isMultipart,
  readForm,
  readJson,
} from "@/lib/posts-api";

// GET /api/pages/:slug/posts: every post, newest first, with ids for editing.
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/pages/[slug]/posts">,
): Promise<Response> {
  const authorized = await authorize(request, (await ctx.params).slug);
  if (!authorized.ok) return authorized.response;
  return Response.json({ posts: await PageApi.listPosts(authorized.page) });
}

// Reads a create request: a JSON body, or multipart/form-data with that JSON
// in a "post" field plus "photo" files and optional "alt" texts in order.
async function readCreate(
  request: Request,
): Promise<
  | { ok: true; json: unknown; photos: NewPhoto[] }
  | { ok: false; response: Response }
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

// POST /api/pages/:slug/posts: create a post.
// Body: { title, body?, createdAt? (ISO with timezone), notify? (default false) },
// or multipart/form-data to attach photos (see readCreate).
export async function POST(
  request: Request,
  ctx: RouteContext<"/api/pages/[slug]/posts">,
): Promise<Response> {
  const authorized = await authorize(request, (await ctx.params).slug);
  if (!authorized.ok) return authorized.response;
  const { page } = authorized;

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

  const created = await PageApi.createPost(
    page,
    input.value,
    body.photos,
    "api",
  );
  return created.ok
    ? Response.json(created.value, { status: 201 })
    : failureResponse(created.error);
}
