import { revalidateTag } from "next/cache";
import { PHOTO_LIMITS } from "@/lib/photo-input";
import { Photos } from "@/lib/photos";
import { Posts } from "@/lib/posts";
import {
  apiError,
  checkApiToken,
  isMultipart,
  parseId,
  photoJson,
  readForm,
} from "@/lib/posts-api";

// POST /api/posts/:id/photos: add photos to a post.
// multipart/form-data with "photo" files and optional "alt" texts in the same order.
export async function POST(
  request: Request,
  ctx: RouteContext<"/api/posts/[id]/photos">,
): Promise<Response> {
  const denied = checkApiToken(request);
  if (denied) return denied;
  const { id: rawId } = await ctx.params;
  const id = parseId(rawId);
  const post = id === null ? undefined : await Posts.get(id);
  if (!post) {
    return apiError(
      404,
      "not_found",
      `No post with id ${rawId}. List posts with GET /api/posts to find the right id.`,
    );
  }
  if (!isMultipart(request)) {
    return apiError(
      415,
      "not_multipart",
      "Send photos as multipart/form-data, for example curl -F photo=@picture.jpg -F 'alt=What it shows'.",
    );
  }

  const form = await readForm(request);
  if (!form.ok) return form.response;
  const parsed = await Photos.parseForm(form.form, "photo", "alt");
  if (!parsed.ok) {
    return apiError(
      422,
      "invalid_photo",
      parsed.error.message,
      parsed.error.field === "photos" ? "photo" : "alt",
    );
  }
  if (parsed.value.length === 0) {
    return apiError(422, "invalid_photo", 'Attach at least one "photo" file.', "photo");
  }
  if (post.photos.length + parsed.value.length > PHOTO_LIMITS.perPost) {
    return apiError(
      422,
      "too_many_photos",
      `A post can have up to ${PHOTO_LIMITS.perPost} photos and this one has ${post.photos.length}. Nothing was saved.`,
      "photo",
    );
  }

  let saved;
  try {
    saved = await Photos.add(post.id, parsed.value);
  } catch (error) {
    console.error(`POST /api/posts/${post.id}/photos: inserting into Turso failed`, error);
    return apiError(
      500,
      "save_failed",
      "The photos couldn't be saved, so the post is unchanged. Try again in a moment.",
    );
  }
  revalidateTag(Posts.tag, { expire: 0 });
  return Response.json({ photos: saved.map(photoJson) }, { status: 201 });
}
