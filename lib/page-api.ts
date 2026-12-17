import "server-only";
import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { trackServerEvent } from "@/lib/analytics";
import type { Result } from "@/lib/api-input";
import { Email } from "@/lib/email";
import type { Page } from "@/lib/pages";
import type { PhotoMeta } from "@/lib/photo-input";
import { Photos, type NewPhoto } from "@/lib/photos";
import type { PinInput } from "@/lib/pin-input";
import { Pins, type Pin } from "@/lib/pins";
import type { CreatePostInput, UpdatePostInput } from "@/lib/post-input";
import { POSTS_PER_DAY, Posts, type PostWithPhotos } from "@/lib/posts";
import { Push } from "@/lib/push";
import { Subscribers } from "@/lib/subscribers";

// What a page's API key can do, shared by the REST endpoints
// (app/api/pages/[slug]) and the MCP server (lib/mcp.ts). Callers have already
// checked the key belongs to `page`, and parsed input with lib/post-input.ts
// or lib/pin-input.ts.

// A failure the caller reports as an HTTP status, or an MCP tool error.
export type ApiFailure = {
  status: 404 | 422 | 429 | 500;
  code: string;
  message: string;
  field: string | null;
  // Set for 429s: when the caller may try again.
  retryAfterSeconds: number | null;
};

function failure(
  status: ApiFailure["status"],
  code: string,
  message: string,
  field: string | null = null,
): { ok: false; error: ApiFailure } {
  return {
    ok: false,
    error: { status, code, message, field, retryAfterSeconds: null },
  };
}

function postNotFound(id: number): { ok: false; error: ApiFailure } {
  return failure(
    404,
    "not_found",
    `No post with id ${id} on this page. List the page's posts to find the right id.`,
  );
}

// Response shapes. The OpenAPI document and MCP tool output schemas are
// generated from these, and the *Json functions below are checked against them.

const PhotoJson = z.object({
  id: z.number().int(),
  url: z.string().describe("Path of the image, relative to the site."),
  width: z.number().int(),
  height: z.number().int(),
  alt: z.string(),
});

const PostJson = z.object({
  id: z.number().int(),
  title: z.string(),
  body: z.string(),
  createdAt: z.iso.datetime(),
  photos: z.array(PhotoJson),
});

const PinJson = z.object({
  title: z.string(),
  subtitle: z.string(),
  url: z.string(),
  postId: z.number().int().nullable(),
  updatedAt: z.iso.datetime(),
});

const CreatedPostJson = z.object({
  post: PostJson,
  notified: z.boolean().describe("Whether subscribers were notified."),
  emailPaused: z
    .boolean()
    .describe(
      "True when notify was set but subscribers weren't emailed because the monthly email budget is used up. Devices are still notified.",
    ),
});

export type PhotoJson = z.infer<typeof PhotoJson>;
export type PostJson = z.infer<typeof PostJson>;
export type PinJson = z.infer<typeof PinJson>;
export type CreatedPostJson = z.infer<typeof CreatedPostJson>;

function photoJson(photo: PhotoMeta): PhotoJson {
  return {
    id: photo.id,
    url: `/photos/${photo.id}`,
    width: photo.width,
    height: photo.height,
    alt: photo.alt,
  };
}

function postJson(post: PostWithPhotos): PostJson {
  return {
    id: post.id,
    title: post.title,
    body: post.body,
    createdAt: post.createdAt.toISOString(),
    photos: post.photos.map(photoJson),
  };
}

function pinJson(pin: Pin): PinJson {
  return {
    title: pin.title,
    subtitle: pin.subtitle,
    url: pin.url,
    postId: pin.postId,
    updatedAt: pin.updatedAt.toISOString(),
  };
}

async function listPosts(page: Page): Promise<PostJson[]> {
  return (await Posts.listNewestFirst(page.id)).map(postJson);
}

async function getPost(
  page: Page,
  id: number,
): Promise<Result<PostJson, ApiFailure>> {
  const post = await Posts.get(page.id, id);
  return post ? { ok: true, value: postJson(post) } : postNotFound(id);
}

async function createPost(
  page: Page,
  input: CreatePostInput,
  photos: NewPhoto[],
  via: "api" | "mcp",
): Promise<Result<CreatedPostJson, ApiFailure>> {
  const allowed = await Posts.countNew(page.id);
  if (!allowed.ok) {
    const minutes = allowed.retryAfterMinutes;
    return {
      ok: false,
      error: {
        status: 429,
        code: "too_many_posts",
        message: `This page has had ${POSTS_PER_DAY.limit} posts in the last day, the most it can have, so nothing was published. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`,
        field: null,
        retryAfterSeconds: minutes * 60,
      },
    };
  }

  let post;
  try {
    post = await Posts.create(page.id, input, photos);
  } catch (error) {
    console.error(
      `createPost(${page.slug}) via ${via}: inserting post into Turso failed`,
      error,
    );
    return failure(
      500,
      "save_failed",
      "The post couldn't be saved, so nothing was published. Try again in a moment.",
    );
  }

  // Expire immediately so the next page load shows the new post.
  revalidateTag(Posts.tagFor(page.id), { expire: 0 });
  await trackServerEvent("Post published", { notify: input.notify, via });
  // Over the monthly email budget, subscribers aren't emailed (lib/email-budget.ts).
  const emailPaused = input.notify && (await Email.isPaused("update"));
  if (input.notify) {
    const title = post.title;
    after(() =>
      Promise.all([
        Push.isEnabled() ? Push.notifyNewUpdate(page, title) : null,
        Email.isEnabled() ? Subscribers.notifyNewUpdate(page, title) : null,
      ]),
    );
  }
  return {
    ok: true,
    value: { post: postJson(post), notified: input.notify, emailPaused },
  };
}

// Editing never re-sends notifications.
async function updatePost(
  page: Page,
  id: number,
  changes: UpdatePostInput,
): Promise<Result<PostJson, ApiFailure>> {
  const post = await Posts.update(page.id, id, changes);
  if (!post) return postNotFound(id);
  revalidateTag(Posts.tagFor(page.id), { expire: 0 });
  return {
    ok: true,
    value: postJson({ ...post, photos: await Photos.listForPost(id) }),
  };
}

// Deletes the post and its photos.
async function deletePost(
  page: Page,
  id: number,
): Promise<Result<null, ApiFailure>> {
  if (!(await Posts.remove(page.id, id))) return postNotFound(id);
  revalidateTag(Posts.tagFor(page.id), { expire: 0 });
  return { ok: true, value: null };
}

async function getPin(page: Page): Promise<PinJson | null> {
  const pin = await Pins.get(page.id);
  return pin && pinJson(pin);
}

async function setPin(
  page: Page,
  input: PinInput,
): Promise<Result<PinJson, ApiFailure>> {
  if (input.postId !== null && !(await Posts.get(page.id, input.postId))) {
    return failure(
      422,
      "invalid_input",
      `No post with id ${input.postId} on this page. List the page's posts to find the right id.`,
      "postId",
    );
  }
  let pin;
  try {
    pin = await Pins.set(page.id, input);
  } catch (error) {
    console.error(`setPin(${page.slug}): writing pin to Turso failed`, error);
    return failure(
      500,
      "save_failed",
      "The pinned card couldn't be saved, so nothing changed. Try again in a moment.",
    );
  }
  revalidateTag(Pins.tagFor(page.id), { expire: 0 });
  return { ok: true, value: pinJson(pin) };
}

async function clearPin(page: Page): Promise<boolean> {
  const removed = await Pins.clear(page.id);
  revalidateTag(Pins.tagFor(page.id), { expire: 0 });
  return removed;
}

export const PageApi = {
  PhotoJson,
  PostJson,
  PinJson,
  CreatedPostJson,
  photoJson,
  listPosts,
  getPost,
  createPost,
  updatePost,
  deletePost,
  getPin,
  setPin,
  clearPin,
} as const;
