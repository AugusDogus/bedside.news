"use server";

import { updateTag } from "next/cache";
import { after } from "next/server";
import { trackServerEvent } from "@/lib/analytics";
import type { PinInputError } from "@/lib/pin-input";
import { Photos } from "@/lib/photos";
import { Pins } from "@/lib/pins";
import {
  POSTS_PER_DAY,
  Posts,
  type PostInput,
  type PostInputError,
} from "@/lib/posts";
import { Pages, type Page } from "@/lib/pages";
import { Push } from "@/lib/push";
import { Email } from "@/lib/email";
import { Subscribers } from "@/lib/subscribers";
import { Viewer } from "@/lib/viewer";

// The page a form was submitted from, if the person may post to it. Actions
// take the slug from the client, so the page and membership are checked here.
async function postablePage(
  slug: string,
): Promise<{ ok: true; page: Page } | { ok: false; message: string }> {
  const page = await Pages.find(slug);
  if (page === null) {
    return {
      ok: false,
      message:
        "This page no longer exists, so nothing was saved. Reload to check the address.",
    };
  }
  if (!Viewer.canPost(await Viewer.of(page))) {
    return {
      ok: false,
      message:
        "Only people invited to post on this page can do that, so nothing was saved. Sign in with the account you were invited with.",
    };
  }
  return { ok: true, page };
}

export type PostFormState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      // The field to highlight, or null when the failure isn't tied to one field.
      field: PostInputError["field"] | null;
      values: PostInput;
    }
  // `notice` says something the poster should know, e.g. that subscribers
  // weren't emailed.
  | { status: "posted"; notice: string | null };

export async function createPost(
  slug: string,
  _prev: PostFormState,
  formData: FormData,
): Promise<PostFormState> {
  const values: PostInput = {
    title: String(formData.get("title") ?? ""),
    body: String(formData.get("body") ?? ""),
  };

  const allowed = await postablePage(slug);
  if (!allowed.ok) {
    return { status: "error", message: allowed.message, field: null, values };
  }
  const { page } = allowed;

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

  const withinLimit = await Posts.countNew(page.id);
  if (!withinLimit.ok) {
    return {
      status: "error",
      message: `This page has had ${POSTS_PER_DAY.limit} updates in the last day, the most it can have, so this one wasn't posted. Your text is still here. Try again in ${withinLimit.retryAfterMinutes} ${withinLimit.retryAfterMinutes === 1 ? "minute" : "minutes"}.`,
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
  const emailPaused = notify && (await Email.isPaused("update"));
  if (notify) {
    const title = parsed.value.title;
    // Runs after the response so the poster isn't kept waiting on push services or email.
    after(() =>
      Promise.all([
        Push.isEnabled() ? Push.notifyNewUpdate(page, title) : null,
        Email.isEnabled() ? Subscribers.notifyNewUpdate(page, title) : null,
      ]),
    );
  }
  return {
    status: "posted",
    notice: emailPaused
      ? "Your update is posted and devices with notifications on will hear about it. Email subscribers weren't emailed: Bedside News has sent as many emails as it can this month. They can still read it on the page."
      : null,
  };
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

export async function savePin(
  slug: string,
  _prev: PinFormState,
  formData: FormData,
): Promise<PinFormState> {
  const values: PinFormValues = {
    title: String(formData.get("title") ?? ""),
    subtitle: String(formData.get("subtitle") ?? ""),
    url: String(formData.get("url") ?? ""),
    postId: String(formData.get("postId") ?? ""),
  };
  const allowed = await postablePage(slug);
  if (!allowed.ok) {
    return { status: "error", message: allowed.message, field: null, values };
  }
  const { page } = allowed;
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
  const allowed = await postablePage(slug);
  if (!allowed.ok) {
    return { status: "error", message: allowed.message, field: null };
  }
  const { page } = allowed;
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
