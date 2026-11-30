import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { RateCounter, type RateCheck, type RateRule } from "@/lib/rate-counter";
import { photos, posts, type Post } from "@/db/schema";
import { Photos, type NewPhoto, type PhotoMeta } from "@/lib/photos";
import {
  PostInput,
  type CreatePostInput,
  type UpdatePostInput,
} from "@/lib/post-input";

export type { Post };
export type PostWithPhotos = Post & { photos: PhotoMeta[] };
export type { PostInput, PostInputError } from "@/lib/post-input";

// Posts one page can publish a day, from the site and the API together.
export const POSTS_PER_DAY: RateRule = {
  limit: 50,
  windowMs: 24 * 60 * 60 * 1000,
};

// Counts a new post toward the page's daily limit. Call before create.
function countNew(pageId: string): Promise<RateCheck> {
  return RateCounter.hit(db, `posts:${pageId}`, POSTS_PER_DAY);
}

// Cache tag for a page's post list. Expire it after any write so readers see
// the change. Photo changes expire it too, since photos are listed with posts.
const tagFor = (pageId: string) => `posts:${pageId}`;

// Cached so the list is served without a database round trip. Kept until a
// write expires the tag.
async function listNewestFirst(pageId: string): Promise<PostWithPhotos[]> {
  "use cache";
  cacheLife("max");
  cacheTag(tagFor(pageId));
  const rows = await db
    .select()
    .from(posts)
    .where(eq(posts.pageId, pageId))
    .orderBy(desc(posts.createdAt), desc(posts.id));
  const byPost = await Photos.listForPosts(rows.map((post) => post.id));
  return rows.map((post) => ({ ...post, photos: byPost.get(post.id) ?? [] }));
}

// Every lookup and write below is scoped to a page, so an id from one page
// can't reach another page's posts.
const onPage = (pageId: string, id: number) =>
  and(eq(posts.pageId, pageId), eq(posts.id, id));

async function get(
  pageId: string,
  id: number,
): Promise<PostWithPhotos | undefined> {
  const rows = await db.select().from(posts).where(onPage(pageId, id));
  return rows[0] && { ...rows[0], photos: await Photos.listForPost(id) };
}

// Saves the post and its photos together, so a failed photo leaves no half-made post.
async function create(
  pageId: string,
  input: Pick<CreatePostInput, "title" | "body"> & { createdAt?: Date | null },
  newPhotos: NewPhoto[] = [],
): Promise<PostWithPhotos> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(posts)
      .values({
        pageId,
        title: input.title,
        body: input.body,
        ...(input.createdAt ? { createdAt: input.createdAt } : {}),
      })
      .returning();
    const saved =
      newPhotos.length === 0
        ? []
        : await tx
            .insert(photos)
            .values(Photos.rows(row.id, newPhotos))
            .returning(Photos.metaColumns);
    return { ...row, photos: saved };
  });
}

async function update(
  pageId: string,
  id: number,
  changes: UpdatePostInput,
): Promise<Post | undefined> {
  const [row] = await db
    .update(posts)
    .set(changes)
    .where(onPage(pageId, id))
    .returning();
  return row;
}

// Deletes the post's photos explicitly too, in case foreign keys aren't enforced.
async function remove(pageId: string, id: number): Promise<boolean> {
  return db.transaction(async (tx) => {
    const deleted = await tx
      .delete(posts)
      .where(onPage(pageId, id))
      .returning({ id: posts.id });
    if (deleted.length === 0) return false;
    await tx.delete(photos).where(eq(photos.postId, id));
    return true;
  });
}

export const Posts = {
  tagFor,
  parse: PostInput.fromForm,
  listNewestFirst,
  get,
  countNew,
  create,
  update,
  remove,
} as const;
