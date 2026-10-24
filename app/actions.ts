"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { trackServerEvent } from "@/lib/analytics";
import { Posts, type PostInput, type PostInputError } from "@/lib/posts";
import { Push } from "@/lib/push";
import { currentRole } from "@/lib/session";
import { Sms } from "@/lib/sms";
import { Subscribers } from "@/lib/subscribers";

export type PostFormState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      // The field to highlight, or null when the failure isn't tied to one field.
      field: PostInputError["field"] | null;
      values: PostInput;
    }
  | { status: "posted" };

export async function createPost(
  _prev: PostFormState,
  formData: FormData,
): Promise<PostFormState> {
  const role = await currentRole();
  if (role === null) {
    redirect("/enter");
  }

  const values: PostInput = {
    title: String(formData.get("title") ?? ""),
    body: String(formData.get("body") ?? ""),
  };

  if (role !== "poster") {
    return {
      status: "error",
      message:
        "Only people with the posting password can post. Nothing was saved. Ask whoever runs this site for it.",
      field: null,
      values,
    };
  }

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

  updateTag(Posts.tag);
  const notify = formData.get("notify") === "on";
  await trackServerEvent("Post published", { notify });
  if (notify) {
    const title = parsed.value.title;
    // Runs after the response so the poster isn't kept waiting on push services or Telnyx.
    after(() =>
      Promise.all([
        Push.isEnabled() ? Push.notifyNewUpdate(title) : null,
        Sms.isEnabled() ? Subscribers.notifyNewUpdate(title) : null,
      ]),
    );
  }
  return { status: "posted" };
}
