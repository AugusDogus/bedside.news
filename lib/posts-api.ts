import "server-only";
import { ApiKeys } from "@/lib/api-keys";
import { Pages, type Page } from "@/lib/pages";
import type { PhotoMeta } from "@/lib/photo-input";
import type { PostWithPhotos } from "@/lib/posts";
import { Slug } from "@/lib/slug";

// Helpers for the /api/pages/[slug] endpoints: API-key auth and JSON
// responses. Each page has its own keys, made in its settings (lib/api-keys.ts).

export function apiError(
  status: number,
  code: string,
  message: string,
  field: string | null = null,
): Response {
  return Response.json({ error: { code, message, field } }, { status });
}

function unauthorized(message: string): Response {
  return Response.json(
    { error: { code: "unauthorized", message, field: null } },
    { status: 401, headers: { "WWW-Authenticate": "Bearer" } },
  );
}

export type Authorized =
  { ok: true; page: Page } | { ok: false; response: Response };

// Checks the API key, then that it belongs to the page named in the URL.
export async function authorize(
  request: Request,
  rawSlug: string,
): Promise<Authorized> {
  const header = request.headers.get("authorization") ?? "";
  const key = /^Bearer\s+(.+)$/i.exec(header)?.[1]?.trim();
  if (!key) {
    return {
      ok: false,
      response: unauthorized(
        "Send the page's API key as \"Authorization: Bearer <key>\". Make one in the page's settings.",
      ),
    };
  }
  const keyPageId = await ApiKeys.pageFor(key);
  if (keyPageId === null) {
    return {
      ok: false,
      response: unauthorized(
        "That API key isn't valid. It may have been revoked. Make a new one in the page's settings.",
      ),
    };
  }
  const slug = Slug.parse(rawSlug);
  const page = slug === null ? null : await Pages.bySlug(slug);
  // A key for another page gets the same answer as a missing page.
  if (page === null || page.id !== keyPageId) {
    return {
      ok: false,
      response: apiError(
        404,
        "page_not_found",
        `There's no page at /${rawSlug} for this API key. Check the page address in the URL, and that the key was made in that page's settings.`,
      ),
    };
  }
  return { ok: true, page };
}

// Request bodies over this size are rejected before parsing.
const MAX_BODY_BYTES = 32 * 1024;

export async function readJson(
  request: Request,
): Promise<{ ok: true; json: unknown } | { ok: false; response: Response }> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return {
      ok: false,
      response: apiError(413, "too_large", "Request body is too large."),
    };
  }
  try {
    return { ok: true, json: JSON.parse(text) };
  } catch {
    return {
      ok: false,
      response: apiError(
        400,
        "invalid_json",
        "The request body isn't valid JSON.",
      ),
    };
  }
}

export function photoJson(photo: PhotoMeta) {
  return {
    id: photo.id,
    url: `/photos/${photo.id}`,
    width: photo.width,
    height: photo.height,
    alt: photo.alt,
  };
}

export function postJson(post: PostWithPhotos) {
  return {
    id: post.id,
    title: post.title,
    body: post.body,
    createdAt: post.createdAt.toISOString(),
    photos: post.photos.map(photoJson),
  };
}

// Reads a multipart request's form data, or the error response to send.
export async function readForm(
  request: Request,
): Promise<{ ok: true; form: FormData } | { ok: false; response: Response }> {
  try {
    return { ok: true, form: await request.formData() };
  } catch {
    return {
      ok: false,
      response: apiError(
        400,
        "invalid_form",
        "The request body isn't valid multipart/form-data. Send photos with curl -F, for example -F photo=@picture.jpg.",
      ),
    };
  }
}

export function isMultipart(request: Request): boolean {
  return (request.headers.get("content-type") ?? "").startsWith(
    "multipart/form-data",
  );
}

// Parses the [id] route segment.
export function parseId(raw: string): number | null {
  return /^\d+$/.test(raw) ? Number(raw) : null;
}
