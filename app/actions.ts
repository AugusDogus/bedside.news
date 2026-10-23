"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Access } from "@/lib/access";
import { Posts, type PostInput, type PostInputError } from "@/lib/posts";

export type PostFormState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      // The field to highlight, or null when the failure isn't tied to one field.
      field: PostInputError["field"] | null;
      values: PostInput;
    }
  | { status: "posted"; author: string };

export async function createPost(
  _prev: PostFormState,
  formData: FormData,
): Promise<PostFormState> {
  const token = (await cookies()).get(Access.cookieName)?.value;
  if (!Access.isTokenValid(token)) {
    redirect("/enter");
  }

  const values: PostInput = {
    author: String(formData.get("author") ?? ""),
    title: String(formData.get("title") ?? ""),
    body: String(formData.get("body") ?? ""),
  };

  const parsed = Posts.parse(formData);
  if (!parsed.ok) {
    return {
      status: "error",
      message: parsed.error.message,
      field: parsed.error.field,
      values,
    };
  }

  try {
    await Posts.create(parsed.value);
  } catch (error) {
    console.error("createPost: inserting post into Turso failed", error);
    return {
      status: "error",
      message:
        "Your update couldn't be saved, so nothing was posted. Your text is still here. Try again in a moment.",
      field: null,
      values,
    };
  }

  refresh();
  return { status: "posted", author: parsed.value.author };
}
