"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { trackServerEvent } from "@/lib/analytics";
import type { PinInputError } from "@/lib/pin-input";
import { Photos } from "@/lib/photos";
import { Pins } from "@/lib/pins";
import { Posts, type PostInput, type PostInputError } from "@/lib/posts";
import { Pages, type Page } from "@/lib/pages";
import { Push } from "@/lib/push";
import { currentRole } from "@/lib/session";
import { Slug } from "@/lib/slug";
import { Sms } from "@/lib/sms";
import { Subscribers } from "@/lib/subscribers";

// The page a form was submitted from. Actions take the slug from the client,
// so it's looked up again here rather than trusted.
async function pageFrom(slug: string): Promise<Page | null> {
  const parsed = Slug.parse(slug);
  return parsed === null ? null : Pages.bySlug(parsed);
}

const PAGE_GONE =
  "This page no longer exists, so nothing was saved. Reload to check the address.";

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
  slug: string,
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

  const page = await pageFrom(slug);
  if (page === null) {
    return { status: "error", message: PAGE_GONE, field: null, values };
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

  const photos = await Photos.parseForm(formData, "photos", "alt");
  if (!photos.ok) {
    return {
      status: "error",
      message: `${photos.error.message} Pick the photos again before posting.`,
      field: null,
      values,
    };
  }

  try {
    await Posts.create(page.id, parsed.value, photos.value);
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

  updateTag(Posts.tagFor(page.id));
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

export type PinFormState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      field: PinInputError["field"];
      // What was submitted, so the form keeps it; absent when removing.
      values?: PinFormValues;
    }
  | { status: "saved" };

export type PinFormValues = Record<
  "title" | "subtitle" | "url" | "postId",
  string
>;

async function requirePoster(): Promise<PinFormState | null> {
  const role = await currentRole();
  if (role === null) redirect("/enter");
  return role === "poster"
    ? null
    : {
        status: "error",
        message:
          "Only people with the posting password can change the pinned card. Nothing was changed.",
        field: null,
      };
}

export async function savePin(
  slug: string,
  _prev: PinFormState,
  formData: FormData,
): Promise<PinFormState> {
  const denied = await requirePoster();
  if (denied) return denied;

  const values: PinFormValues = {
    title: String(formData.get("title") ?? ""),
    subtitle: String(formData.get("subtitle") ?? ""),
    url: String(formData.get("url") ?? ""),
    postId: String(formData.get("postId") ?? ""),
  };
  const page = await pageFrom(slug);
  if (page === null) {
    return { status: "error", message: PAGE_GONE, field: null, values };
  }
  const parsed = Pins.parseForm(formData);
  if (!parsed.ok) {
    return {
      status: "error",
      message: parsed.error.message,
      field: parsed.error.field,
      values,
    };
  }
  try {
    await Pins.set(page.id, parsed.value);
  } catch (error) {
    console.error("savePin: writing pin to Turso failed", error);
    return {
      status: "error",
      message:
        "The pinned card couldn't be saved, so nothing changed. Your text is still here. Try again in a moment.",
      field: null,
      values,
    };
  }
  updateTag(Pins.tagFor(page.id));
  return { status: "saved" };
}

export async function removePin(slug: string): Promise<PinFormState> {
  const denied = await requirePoster();
  if (denied) return denied;
  const page = await pageFrom(slug);
  if (page === null) {
    return { status: "error", message: PAGE_GONE, field: null };
  }
  try {
    await Pins.clear(page.id);
  } catch (error) {
    console.error("removePin: deleting pin from Turso failed", error);
    return {
      status: "error",
      message:
        "The pinned card couldn't be removed, so it's still showing. Try again in a moment.",
      field: null,
    };
  }
  updateTag(Pins.tagFor(page.id));
  return { status: "saved" };
}
