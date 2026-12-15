// Validates the settings someone enters for a page, from the create and
// settings forms. Pure, so it can be tested without a database.

import { PageColor } from "@/lib/page-color";

export const PAGE_LIMITS = {
  name: 60,
  title: 80,
  // For new or changed passwords; blank means no password. Pages made when
  // the minimum was 3 keep their shorter password until someone changes it.
  viewerPasswordMin: 6,
  viewerPasswordMax: 100,
} as const;

export type PageSettingsInput = {
  // The person the page is about, as people call them, e.g. "John".
  name: string;
  title: string;
  // Blank: no password, so anyone with the link can read the page.
  viewerPassword: string;
  timeZone: string;
  color: PageColor;
};

export type PageInputField = keyof PageSettingsInput;
export type PageInputError = { field: PageInputField; message: string };

// Raw text for each field, as typed. Missing fields count as blank.
export type PageInputValues = Partial<Record<PageInputField, string>>;

type Result<T> = { ok: true; value: T } | { ok: false; error: PageInputError };

function isTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

// "John's Health Updates". The default title for a new page.
function defaultTitle(name: string): string {
  return `${name.trim()}'s Health Updates`;
}

type Trimmed = Record<PageInputField, string>;

// What the checks need to know beyond the form: the page's saved password,
// when editing one, so an unchanged older short password still saves.
export type PageInputContext = { currentPassword: string | null };

const NEW_PAGE: PageInputContext = { currentPassword: null };

function trim(values: PageInputValues): Trimmed {
  const name = (values.name ?? "").trim();
  return {
    name,
    // A blank title falls back to the default.
    title: (values.title ?? "").trim() || defaultTitle(name),
    viewerPassword: (values.viewerPassword ?? "").trim(),
    timeZone: (values.timeZone ?? "").trim(),
    color: (values.color ?? "").trim(),
  };
}

// Forms without a color picker get the default.
function colorOf(raw: string): PageColor | null {
  return raw === "" ? PageColor.default : PageColor.parse(raw);
}

const COLOR_MESSAGE = "Pick one of the colors shown.";

// The problem with one field, or null when it's fine.
const CHECKS: Record<
  PageInputField,
  (value: Trimmed, context: PageInputContext) => string | null
> = {
  name: ({ name }) => {
    if (name === "") return "Enter the name of the person this page is about.";
    if (name.length > PAGE_LIMITS.name) {
      return `Keep the name under ${PAGE_LIMITS.name} characters. A first name works best.`;
    }
    return null;
  },
  title: ({ title }) =>
    title.length > PAGE_LIMITS.title
      ? `Keep the title under ${PAGE_LIMITS.title} characters.`
      : null,
  viewerPassword: ({ viewerPassword }, { currentPassword }) => {
    if (
      viewerPassword !== "" &&
      viewerPassword.length < PAGE_LIMITS.viewerPasswordMin &&
      viewerPassword !== currentPassword
    ) {
      return `Use a password of at least ${PAGE_LIMITS.viewerPasswordMin} characters, or leave it blank so anyone with the link can read the page.`;
    }
    if (viewerPassword.length > PAGE_LIMITS.viewerPasswordMax) {
      return `Keep the password under ${PAGE_LIMITS.viewerPasswordMax} characters.`;
    }
    return null;
  },
  timeZone: ({ timeZone }) =>
    isTimeZone(timeZone) ? null : "Pick the time zone to show post times in.",
  color: ({ color }) => (colorOf(color) === null ? COLOR_MESSAGE : null),
};

const FIELDS: readonly PageInputField[] = [
  "name",
  "title",
  "viewerPassword",
  "timeZone",
  "color",
];

// The first problem among `fields`, in form order, or null. Lets a form that
// asks for a few fields at a time check just those.
function errorIn(
  values: PageInputValues,
  fields: readonly PageInputField[],
  context: PageInputContext = NEW_PAGE,
): PageInputError | null {
  const trimmed = trim(values);
  for (const field of FIELDS) {
    if (!fields.includes(field)) continue;
    const message = CHECKS[field](trimmed, context);
    if (message !== null) return { field, message };
  }
  return null;
}

function fromValues(
  values: PageInputValues,
  context: PageInputContext = NEW_PAGE,
): Result<PageSettingsInput> {
  const error = errorIn(values, FIELDS, context);
  if (error) return { ok: false, error };
  const { name, title, viewerPassword, timeZone, color } = trim(values);
  const picked = colorOf(color);
  if (picked === null) {
    return { ok: false, error: { field: "color", message: COLOR_MESSAGE } };
  }
  return {
    ok: true,
    value: { name, title, viewerPassword, timeZone, color: picked },
  };
}

// Reads the create or settings form. Settings pass the page's saved password.
function fromForm(
  form: FormData,
  context: PageInputContext = NEW_PAGE,
): Result<PageSettingsInput> {
  const values: PageInputValues = {};
  for (const field of FIELDS) {
    const value = form.get(field);
    if (typeof value === "string") values[field] = value;
  }
  return fromValues(values, context);
}

export const PageInput = {
  defaultTitle,
  errorIn,
  fromValues,
  fromForm,
  isTimeZone,
} as const;
