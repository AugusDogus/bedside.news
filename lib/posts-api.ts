import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import type { Post } from "@/db/schema";

// Helpers for the /api/posts endpoints: API-key auth and JSON responses.
// The key (POSTS_API_TOKEN) is separate from the posting password, which is
// short and typed by people; this one is long and random, for scripts.

export function apiError(
  status: number,
  code: string,
  message: string,
  field: string | null = null,
): Response {
  return Response.json({ error: { code, message, field } }, { status });
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

// Returns null when authorized, or the error response to send.
export function checkApiToken(request: Request): Response | null {
  const expected = process.env.POSTS_API_TOKEN;
  if (!expected) {
    return apiError(
      503,
      "not_configured",
      "The posts API is turned off because POSTS_API_TOKEN isn't set. Add it in the Vercel project's environment variables and redeploy.",
    );
  }
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  // Compare digests so the check takes the same time whatever the input length.
  if (!match || !timingSafeEqual(digest(match[1].trim()), digest(expected))) {
    return Response.json(
      {
        error: {
          code: "unauthorized",
          message:
            'Missing or wrong API key. Send "Authorization: Bearer <POSTS_API_TOKEN>".',
          field: null,
        },
      },
      { status: 401, headers: { "WWW-Authenticate": "Bearer" } },
    );
  }
  return null;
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

export function postJson(post: Post) {
  return {
    id: post.id,
    title: post.title,
    body: post.body,
    createdAt: post.createdAt.toISOString(),
  };
}

// Parses the [id] route segment.
export function parseId(raw: string): number | null {
  return /^\d+$/.test(raw) ? Number(raw) : null;
}
