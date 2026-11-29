import { POST_LIMITS } from "@/lib/post-limits";

// Parsing and validation for post content, shared by the post form and the
// /api/posts endpoints. Pure: no database or request access.

export type PostInput = { title: string; body: string };

export type PostField = keyof PostInput;

export type PostInputError = { field: PostField; message: string };

// API input can also fail on fields the form doesn't have, or unknown fields.
export type ApiInputError = { field: string | null; message: string };

export type CreatePostInput = PostInput & {
  // When the update happened; defaults to now. Lets posts be backdated.
  createdAt: Date | null;
  // Send push and email notifications to subscribers.
  notify: boolean;
};

export type UpdatePostInput = Partial<PostInput> & { createdAt?: Date };

type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

function checkTitle(title: string): PostInputError | null {
  if (!title) {
    return { field: "title", message: "Add a short title for the update." };
  }
  if (title.length > POST_LIMITS.title) {
    return {
      field: "title",
      message: `Keep this under ${POST_LIMITS.title} characters.`,
    };
  }
  return null;
}

function checkBody(body: string): PostInputError | null {
  return body.length > POST_LIMITS.body
    ? {
        field: "body",
        message: `Keep this under ${POST_LIMITS.body} characters.`,
      }
    : null;
}

function readField(formData: FormData, field: PostField): string {
  const value = formData.get(field);
  return typeof value === "string" ? value.trim() : "";
}

function fromForm(formData: FormData): Result<PostInput, PostInputError> {
  const input: PostInput = {
    title: readField(formData, "title"),
    body: readField(formData, "body"),
  };
  const error = checkTitle(input.title) ?? checkBody(input.body);
  return error ? { ok: false, error } : { ok: true, value: input };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function unknownFields(
  json: Record<string, unknown>,
  allowed: readonly string[],
): ApiInputError | null {
  const extra = Object.keys(json).filter((key) => !allowed.includes(key));
  return extra.length === 0
    ? null
    : {
        field: extra[0],
        message: `Unknown field(s): ${extra.join(", ")}. Allowed: ${allowed.join(", ")}.`,
      };
}

function parseString(
  json: Record<string, unknown>,
  field: PostField,
): Result<string | undefined, ApiInputError> {
  const value = json[field];
  if (value === undefined) return { ok: true, value: undefined };
  if (typeof value !== "string") {
    return {
      ok: false,
      error: { field, message: `"${field}" must be a string.` },
    };
  }
  return { ok: true, value: value.trim() };
}

// Requires an explicit timezone so "2:23 PM" can't silently mean UTC.
const ISO_WITH_ZONE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

function parseCreatedAt(
  value: unknown,
): Result<Date | undefined, ApiInputError> {
  if (value === undefined) return { ok: true, value: undefined };
  const date =
    typeof value === "string" && ISO_WITH_ZONE.test(value)
      ? new Date(value)
      : null;
  if (date === null || Number.isNaN(date.getTime())) {
    return {
      ok: false,
      error: {
        field: "createdAt",
        message:
          '"createdAt" must be an ISO 8601 time with a timezone, like "2026-10-24T14:23:00-05:00".',
      },
    };
  }
  return { ok: true, value: date };
}

function parseCreate(json: unknown): Result<CreatePostInput, ApiInputError> {
  if (!isRecord(json)) {
    return {
      ok: false,
      error: { field: null, message: "Send a JSON object." },
    };
  }
  const extra = unknownFields(json, ["title", "body", "createdAt", "notify"]);
  if (extra) return { ok: false, error: extra };

  const title = parseString(json, "title");
  if (!title.ok) return title;
  const body = parseString(json, "body");
  if (!body.ok) return body;
  const createdAt = parseCreatedAt(json.createdAt);
  if (!createdAt.ok) return createdAt;
  if (json.notify !== undefined && typeof json.notify !== "boolean") {
    return {
      ok: false,
      error: { field: "notify", message: '"notify" must be true or false.' },
    };
  }

  const input: PostInput = { title: title.value ?? "", body: body.value ?? "" };
  const error = checkTitle(input.title) ?? checkBody(input.body);
  if (error) return { ok: false, error };
  return {
    ok: true,
    value: {
      ...input,
      createdAt: createdAt.value ?? null,
      notify: json.notify === true,
    },
  };
}

function parseUpdate(json: unknown): Result<UpdatePostInput, ApiInputError> {
  if (!isRecord(json)) {
    return {
      ok: false,
      error: { field: null, message: "Send a JSON object." },
    };
  }
  const extra = unknownFields(json, ["title", "body", "createdAt"]);
  if (extra) return { ok: false, error: extra };

  const title = parseString(json, "title");
  if (!title.ok) return title;
  const body = parseString(json, "body");
  if (!body.ok) return body;
  const createdAt = parseCreatedAt(json.createdAt);
  if (!createdAt.ok) return createdAt;

  const update: UpdatePostInput = {};
  if (title.value !== undefined) update.title = title.value;
  if (body.value !== undefined) update.body = body.value;
  if (createdAt.value !== undefined) update.createdAt = createdAt.value;
  if (Object.keys(update).length === 0) {
    return {
      ok: false,
      error: {
        field: null,
        message:
          'Nothing to change. Send at least one of "title", "body", "createdAt".',
      },
    };
  }
  const error =
    (update.title !== undefined ? checkTitle(update.title) : null) ??
    (update.body !== undefined ? checkBody(update.body) : null);
  return error ? { ok: false, error } : { ok: true, value: update };
}

export const PostInput = { fromForm, parseCreate, parseUpdate } as const;
