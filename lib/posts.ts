import "server-only";
import { desc } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { posts, type NewPost, type Post } from "@/db/schema";
import { POST_LIMITS } from "@/lib/post-limits";

export type { Post };

export type PostInput = Pick<NewPost, "title" | "body">;

export type PostInputError = {
  field: keyof PostInput;
  message: string;
};

function readField(formData: FormData, field: keyof PostInput): string {
  const value = formData.get(field);
  return typeof value === "string" ? value.trim() : "";
}

function parse(
  formData: FormData,
): { ok: true; value: PostInput } | { ok: false; error: PostInputError } {
  const input: PostInput = {
    title: readField(formData, "title"),
    body: readField(formData, "body"),
  };

  if (!input.title) {
    return {
      ok: false,
      error: { field: "title", message: "Add a short title for the update." },
    };
  }
  for (const field of ["title", "body"] as const) {
    if (input[field].length > POST_LIMITS[field]) {
      return {
        ok: false,
        error: {
          field,
          message: `Keep this under ${POST_LIMITS[field]} characters.`,
        },
      };
    }
  }
  return { ok: true, value: input };
}

// Cache tag for the post list. Expire it after any write so readers see the change.
const TAG = "posts";

// Cached so the list is prerendered into the page shell and served without a
// database round trip. Kept until a new post expires the tag.
async function listNewestFirst(): Promise<Post[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAG);
  return db.select().from(posts).orderBy(desc(posts.createdAt), desc(posts.id));
}

async function create(input: PostInput): Promise<void> {
  await db.insert(posts).values(input);
}

export const Posts = { tag: TAG, parse, listNewestFirst, create } as const;
