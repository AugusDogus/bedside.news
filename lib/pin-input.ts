import { z } from "zod";
import { ApiInput, type ApiInputError, type Result } from "@/lib/api-input";

// Parsing and validation for the pinned card above the timeline, shared by the
// pin form and PUT /api/pin. Pure: no database or request access.

export const PIN_LIMITS = {
  title: 80,
  subtitle: 140,
  url: 2000,
} as const;

export type PinInput = {
  title: string;
  subtitle: string;
  // Where the card opens, in a new tab. Always http(s).
  url: string;
  // A post the card's "Read more" jumps to, or null for none.
  postId: number | null;
};

export type PinField = keyof PinInput;

export type PinInputError = { field: PinField | null; message: string };

const WEB_URL_MESSAGE = 'Use a full web address starting with "https://".';

function isWebUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

const title = ApiInput.string("title", "Add a short title for the card.")
  .trim()
  .min(1, "Add a short title for the card.")
  .max(PIN_LIMITS.title, `Keep the title under ${PIN_LIMITS.title} characters.`);

const subtitle = ApiInput.string("subtitle", '"subtitle" must be a string.')
  .trim()
  .max(
    PIN_LIMITS.subtitle,
    `Keep the subtitle under ${PIN_LIMITS.subtitle} characters.`,
  );

const url = ApiInput.string("url", WEB_URL_MESSAGE)
  .trim()
  .max(PIN_LIMITS.url, WEB_URL_MESSAGE)
  .refine(isWebUrl, WEB_URL_MESSAGE)
  .describe("Where the card opens, in a new tab. http or https only.");

const postId = z
  .number({
    error: '"postId" must be a post id from GET /api/posts, or null.',
  })
  .int('"postId" must be a post id from GET /api/posts, or null.')
  .positive('"postId" must be a post id from GET /api/posts, or null.')
  .nullable()
  .describe("A post the card's \"Read more\" jumps to, or null for none.");

// PUT /api/pin replaces the whole pin, so every field but title/url is optional.
const apiSchema = ApiInput.object({
  title,
  subtitle: subtitle.default(""),
  url,
  postId: postId.default(null),
});

function parsePostId(raw: string): number | null | undefined {
  if (raw === "") return null;
  return /^\d+$/.test(raw) ? Number(raw) : undefined;
}

function readField(formData: FormData, field: PinField): string {
  const value = formData.get(field);
  return typeof value === "string" ? value : "";
}

const FORM_FIELDS = { title, subtitle, url } as const;

function fromForm(formData: FormData): Result<PinInput, PinInputError> {
  const parsedPostId = parsePostId(readField(formData, "postId").trim());
  if (parsedPostId === undefined) {
    return {
      ok: false,
      error: { field: "postId", message: "Pick a post from the list." },
    };
  }
  const values = { title: "", subtitle: "", url: "" };
  for (const field of ["title", "subtitle", "url"] as const) {
    const parsed = FORM_FIELDS[field].safeParse(readField(formData, field));
    if (!parsed.success) {
      return {
        ok: false,
        error: { field, message: ApiInput.firstError(parsed.error).message },
      };
    }
    values[field] = parsed.data;
  }
  return { ok: true, value: { ...values, postId: parsedPostId } };
}

function parseApi(json: unknown): Result<PinInput, ApiInputError> {
  return ApiInput.parse(apiSchema, json);
}

export const PinInput = { apiSchema, fromForm, parseApi } as const;
