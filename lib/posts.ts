import "server-only";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { posts, type NewPost, type Post } from "@/db/schema";
import { POST_LIMITS } from "@/lib/post-limits";

export type { Post };

export type PostInput = Pick<NewPost, "author" | "title" | "body">;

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
    author: readField(formData, "author"),
    title: readField(formData, "title"),
    body: readField(formData, "body"),
  };

  if (!input.author) {
    return {
      ok: false,
      error: {
        field: "author",
        message: "Add your name so people know who posted.",
      },
    };
  }
  if (!input.title) {
    return {
      ok: false,
      error: { field: "title", message: "Add a short title for the update." },
    };
  }
  for (const field of ["author", "title", "body"] as const) {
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

function listNewestFirst(): Promise<Post[]> {
  return db.select().from(posts).orderBy(desc(posts.createdAt), desc(posts.id));
}

async function create(input: PostInput): Promise<void> {
  await db.insert(posts).values(input);
}

export const Posts = { parse, listNewestFirst, create } as const;
