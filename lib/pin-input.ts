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

type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

function check(input: PinInput): PinInputError | null {
  if (!input.title) {
    return { field: "title", message: "Add a short title for the card." };
  }
  if (input.title.length > PIN_LIMITS.title) {
    return {
      field: "title",
      message: `Keep the title under ${PIN_LIMITS.title} characters.`,
    };
  }
  if (input.subtitle.length > PIN_LIMITS.subtitle) {
    return {
      field: "subtitle",
      message: `Keep the subtitle under ${PIN_LIMITS.subtitle} characters.`,
    };
  }
  if (!isWebUrl(input.url) || input.url.length > PIN_LIMITS.url) {
    return {
      field: "url",
      message: 'Use a full web address starting with "https://".',
    };
  }
  return null;
}

function isWebUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

function parsePostId(raw: string): number | null | undefined {
  if (raw === "") return null;
  return /^\d+$/.test(raw) ? Number(raw) : undefined;
}

function readField(formData: FormData, field: PinField): string {
  const value = formData.get(field);
  return typeof value === "string" ? value.trim() : "";
}

function fromForm(formData: FormData): Result<PinInput, PinInputError> {
  const postId = parsePostId(readField(formData, "postId"));
  if (postId === undefined) {
    return {
      ok: false,
      error: { field: "postId", message: "Pick a post from the list." },
    };
  }
  const input: PinInput = {
    title: readField(formData, "title"),
    subtitle: readField(formData, "subtitle"),
    url: readField(formData, "url"),
    postId,
  };
  const error = check(input);
  return error ? { ok: false, error } : { ok: true, value: input };
}

const API_FIELDS = ["title", "subtitle", "url", "postId"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function apiString(
  json: Record<string, unknown>,
  field: "title" | "subtitle" | "url",
): Result<string, PinInputError> {
  const value = json[field];
  if (value === undefined) return { ok: true, value: "" };
  return typeof value === "string"
    ? { ok: true, value: value.trim() }
    : { ok: false, error: { field, message: `"${field}" must be a string.` } };
}

// PUT /api/pin replaces the whole pin, so every field but title/url is optional.
function parseApi(json: unknown): Result<PinInput, PinInputError> {
  if (!isRecord(json)) {
    return {
      ok: false,
      error: { field: null, message: "Send a JSON object." },
    };
  }
  const extra = Object.keys(json).filter(
    (key) => !(API_FIELDS as readonly string[]).includes(key),
  );
  if (extra.length > 0) {
    return {
      ok: false,
      error: {
        field: null,
        message: `Unknown field(s): ${extra.join(", ")}. Allowed: ${API_FIELDS.join(", ")}.`,
      },
    };
  }
  const title = apiString(json, "title");
  if (!title.ok) return title;
  const subtitle = apiString(json, "subtitle");
  if (!subtitle.ok) return subtitle;
  const url = apiString(json, "url");
  if (!url.ok) return url;
  const rawPostId = json.postId ?? null;
  if (
    rawPostId !== null &&
    !(
      typeof rawPostId === "number" &&
      Number.isInteger(rawPostId) &&
      rawPostId > 0
    )
  ) {
    return {
      ok: false,
      error: {
        field: "postId",
        message: '"postId" must be a post id from GET /api/posts, or null.',
      },
    };
  }
  const input: PinInput = {
    title: title.value,
    subtitle: subtitle.value,
    url: url.value,
    postId: rawPostId,
  };
  const error = check(input);
  return error ? { ok: false, error } : { ok: true, value: input };
}

export const PinInput = { fromForm, parseApi } as const;
