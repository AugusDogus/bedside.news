import { z } from "zod";
import { ApiInput, type ApiInputError, type Result } from "@/lib/api-input";
import { POST_LIMITS } from "@/lib/post-limits";

// Parsing and validation for post content, shared by the post form and the
// /api/posts endpoints. Pure: no database or request access.

export type PostInput = { title: string; body: string };

export type PostField = keyof PostInput;

export type PostInputError = { field: PostField; message: string };

export type { ApiInputError };

export type CreatePostInput = PostInput & {
  // When the update happened; defaults to now. Lets posts be backdated.
  createdAt: Date | null;
  // Send push and email notifications to subscribers.
  notify: boolean;
};

export type UpdatePostInput = Partial<PostInput> & { createdAt?: Date };

const title = ApiInput.string("title", "Add a short title for the update.")
  .trim()
  .min(1, "Add a short title for the update.")
  .max(POST_LIMITS.title, `Keep this under ${POST_LIMITS.title} characters.`)
  .describe("Short headline for the update.");

const body = ApiInput.string("body", '"body" must be a string.')
  .trim()
  .max(POST_LIMITS.body, `Keep this under ${POST_LIMITS.body} characters.`)
  .describe(
    "Plain text. [text](https://…) renders as a link (http and https only).",
  );

// Requires an explicit timezone so "2:23 PM" can't silently mean UTC.
const ISO_WITH_ZONE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

const CREATED_AT_MESSAGE =
  '"createdAt" must be an ISO 8601 time with a timezone, like "2026-10-24T14:23:00-05:00".';

const createdAt = z
  .string({ error: CREATED_AT_MESSAGE })
  .regex(ISO_WITH_ZONE, CREATED_AT_MESSAGE)
  .refine((value) => !Number.isNaN(new Date(value).getTime()), {
    error: CREATED_AT_MESSAGE,
  })
  .transform((value) => new Date(value))
  .describe(
    "When the update happened, as ISO 8601 with a timezone. Defaults to now.",
  );

const createSchema = ApiInput.object({
  title,
  body: body.default(""),
  createdAt: createdAt.optional(),
  notify: z
    .boolean({ error: '"notify" must be true or false.' })
    .default(false)
    .describe("Notify subscribers by push and email."),
});

const updateSchema = ApiInput.object({
  title: title.optional(),
  body: body.optional(),
  createdAt: createdAt.optional(),
}).refine(
  (update) =>
    update.title !== undefined ||
    update.body !== undefined ||
    update.createdAt !== undefined,
  'Nothing to change. Send at least one of "title", "body", "createdAt".',
);

function readField(formData: FormData, field: PostField): string {
  const value = formData.get(field);
  return typeof value === "string" ? value : "";
}

function fromForm(formData: FormData): Result<PostInput, PostInputError> {
  const parsedTitle = title.safeParse(readField(formData, "title"));
  if (!parsedTitle.success) {
    return {
      ok: false,
      error: {
        field: "title",
        message: ApiInput.firstError(parsedTitle.error).message,
      },
    };
  }
  const parsedBody = body.safeParse(readField(formData, "body"));
  if (!parsedBody.success) {
    return {
      ok: false,
      error: {
        field: "body",
        message: ApiInput.firstError(parsedBody.error).message,
      },
    };
  }
  return { ok: true, value: { title: parsedTitle.data, body: parsedBody.data } };
}

function parseCreate(json: unknown): Result<CreatePostInput, ApiInputError> {
  const parsed = ApiInput.parse(createSchema, json);
  return parsed.ok
    ? {
        ok: true,
        value: { ...parsed.value, createdAt: parsed.value.createdAt ?? null },
      }
    : parsed;
}

function parseUpdate(json: unknown): Result<UpdatePostInput, ApiInputError> {
  return ApiInput.parse(updateSchema, json);
}

export const PostInput = {
  createSchema,
  updateSchema,
  fromForm,
  parseCreate,
  parseUpdate,
} as const;
