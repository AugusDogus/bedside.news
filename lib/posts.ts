import "server-only";
import { desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { posts, type Post } from "@/db/schema";
import {
  PostInput,
  type CreatePostInput,
  type UpdatePostInput,
} from "@/lib/post-input";

export type { Post };
export type { PostInput, PostInputError } from "@/lib/post-input";

// Cache tag for the post list. Expire it after any write so readers see the change.
const TAG = "posts";

// Cached so the list is prerendered into the page shell and served without a
// database round trip. Kept until a write expires the tag.
async function listNewestFirst(): Promise<Post[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAG);
  return db.select().from(posts).orderBy(desc(posts.createdAt), desc(posts.id));
}

async function get(id: number): Promise<Post | undefined> {
  const rows = await db.select().from(posts).where(eq(posts.id, id));
  return rows[0];
}

async function create(
  input: Pick<CreatePostInput, "title" | "body"> & { createdAt?: Date | null },
): Promise<Post> {
  const [row] = await db
    .insert(posts)
    .values({
      title: input.title,
      body: input.body,
      ...(input.createdAt ? { createdAt: input.createdAt } : {}),
    })
    .returning();
  return row;
}

async function update(
  id: number,
  changes: UpdatePostInput,
): Promise<Post | undefined> {
  const [row] = await db
    .update(posts)
    .set(changes)
    .where(eq(posts.id, id))
    .returning();
  return row;
}

async function remove(id: number): Promise<boolean> {
  const deleted = await db
    .delete(posts)
    .where(eq(posts.id, id))
    .returning({ id: posts.id });
  return deleted.length > 0;
}

export const Posts = {
  tag: TAG,
  parse: PostInput.fromForm,
  listNewestFirst,
  get,
  create,
  update,
  remove,
} as const;
