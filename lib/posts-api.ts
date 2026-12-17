import "server-only";
import { ApiKeys } from "@/lib/api-keys";
import { Pages, type Page } from "@/lib/pages";
import type { ApiFailure } from "@/lib/page-api";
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

// The HTTP response for a failed lib/page-api.ts operation.
export function failureResponse(failure: ApiFailure): Response {
  const response = apiError(
    failure.status,
    failure.code,
    failure.message,
    failure.field,
  );
  if (failure.retryAfterSeconds !== null) {
    response.headers.set("Retry-After", String(failure.retryAfterSeconds));
  }
  return response;
}

function unauthorized(message: string): Response {
  return Response.json(
    { error: { code: "unauthorized", message, field: null } },
    { status: 401, headers: { "WWW-Authenticate": "Bearer" } },
  );
}

export type Authorized =
  { ok: true; page: Page } | { ok: false; response: Response };

// Finds the page whose API key the request carries as a bearer token.
async function keyPage(
  request: Request,
): Promise<{ ok: true; pageId: string } | { ok: false; response: Response }> {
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
  const pageId = await ApiKeys.pageFor(key);
  if (pageId === null) {
    return {
      ok: false,
      response: unauthorized(
        "That API key isn't valid. It may have been revoked. Make a new one in the page's settings.",
      ),
    };
  }
  return { ok: true, pageId };
}

// Checks the API key and finds its page, for endpoints without a page in the
// URL (the MCP server).
export async function authorizeKey(request: Request): Promise<Authorized> {
  const key = await keyPage(request);
  if (!key.ok) return key;
  const page = await Pages.byId(key.pageId);
  if (page === null) {
    return {
      ok: false,
      response: unauthorized(
        "That API key's page no longer exists. Make a key on another page.",
      ),
    };
  }
  return { ok: true, page };
}

// Checks the API key, then that it belongs to the page named in the URL.
export async function authorize(
  request: Request,
  rawSlug: string,
): Promise<Authorized> {
  const key = await keyPage(request);
  if (!key.ok) return key;
  const keyPageId = key.pageId;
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
