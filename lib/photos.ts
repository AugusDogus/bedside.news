import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { photos, posts } from "@/db/schema";
import { PhotoImage, type EncodedPhoto } from "@/lib/photo-image";
import {
  PhotoInput,
  type PhotoInputError,
  type PhotoMeta,
} from "@/lib/photo-input";

export type { PhotoMeta, PhotoInputError };

// A checked, re-encoded photo that hasn't been saved yet.
export type NewPhoto = EncodedPhoto & { alt: string };

type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

// Every column but the image bytes, which only /photos/[id] reads.
const metaColumns = {
  id: photos.id,
  postId: photos.postId,
  width: photos.width,
  height: photos.height,
  alt: photos.alt,
};

// Checks and re-encodes the photos in a form: files under `fileField`, with
// optional descriptions under `altField` in the same order.
async function parseForm(
  formData: FormData,
  fileField: string,
  altField: string,
): Promise<Result<NewPhoto[], PhotoInputError>> {
  const checked = PhotoInput.check(
    PhotoInput.filesFrom(formData, fileField),
    PhotoInput.stringsFrom(formData, altField),
  );
  if (!checked.ok) return checked;
  const encoded: NewPhoto[] = [];
  for (const { file, alt } of checked.value) {
    const image = await PhotoImage.encode(
      new Uint8Array(await file.arrayBuffer()),
      file.name,
    );
    if (!image.ok) return image;
    encoded.push({ ...image.value, alt });
  }
  return { ok: true, value: encoded };
}

// Rows to insert for a post's new photos.
function rows(postId: number, newPhotos: NewPhoto[]) {
  const createdAt = new Date();
  return newPhotos.map((photo) => ({ postId, createdAt, ...photo }));
}

async function add(
  postId: number,
  newPhotos: NewPhoto[],
): Promise<PhotoMeta[]> {
  if (newPhotos.length === 0) return [];
  return db
    .insert(photos)
    .values(rows(postId, newPhotos))
    .returning(metaColumns);
}

// Photos for the given posts, grouped by post id, in upload order.
async function listForPosts(
  postIds: number[],
): Promise<Map<number, PhotoMeta[]>> {
  const byPost = new Map<number, PhotoMeta[]>();
  if (postIds.length === 0) return byPost;
  const found = await db
    .select(metaColumns)
    .from(photos)
    .where(inArray(photos.postId, postIds))
    .orderBy(asc(photos.id));
  for (const photo of found) {
    byPost.set(photo.postId, [...(byPost.get(photo.postId) ?? []), photo]);
  }
  return byPost;
}

async function listForPost(postId: number): Promise<PhotoMeta[]> {
  return (await listForPosts([postId])).get(postId) ?? [];
}

// The image and the page it belongs to, so the caller can check access.
async function getImage(
  id: number,
): Promise<{ data: Buffer; contentType: string; pageId: string } | undefined> {
  const found = await db
    .select({
      data: photos.data,
      contentType: photos.contentType,
      pageId: posts.pageId,
    })
    .from(photos)
    .innerJoin(posts, eq(posts.id, photos.postId))
    .where(eq(photos.id, id));
  return found[0];
}

async function remove(postId: number, photoId: number): Promise<boolean> {
  const deleted = await db
    .delete(photos)
    .where(and(eq(photos.id, photoId), eq(photos.postId, postId)))
    .returning({ id: photos.id });
  return deleted.length > 0;
}

export const Photos = {
  metaColumns,
  parseForm,
  rows,
  add,
  listForPosts,
  listForPost,
  getImage,
  remove,
} as const;
