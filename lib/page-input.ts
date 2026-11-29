// Validates the settings someone enters for a page, from the create and
// settings forms. Pure, so it can be tested without a database.

import { PageColor } from "@/lib/page-color";

export const PAGE_LIMITS = {
  name: 60,
  title: 80,
  viewerPasswordMin: 3,
  viewerPasswordMax: 100,
} as const;

export type PageSettingsInput = {
  // The person the page is about, as people call them, e.g. "John".
  name: string;
  title: string;
  viewerPassword: string;
  timeZone: string;
  color: PageColor;
};

export type PageInputField = keyof PageSettingsInput;
export type PageInputError = { field: PageInputField; message: string };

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

function text(form: FormData, field: PageInputField): string {
  return String(form.get(field) ?? "").trim();
}

// Reads the settings form. A blank title falls back to the default.
function fromForm(form: FormData): Result<PageSettingsInput> {
  const name = text(form, "name");
  const title = text(form, "title") || defaultTitle(name);
  const viewerPassword = text(form, "viewerPassword");
  const timeZone = text(form, "timeZone");
  // Forms without a color picker get the default.
  const rawColor = text(form, "color");
  const color = rawColor === "" ? PageColor.default : PageColor.parse(rawColor);

  if (name === "") {
    return fail("name", "Enter the name of the person this page is about.");
  }
  if (name.length > PAGE_LIMITS.name) {
    return fail(
      "name",
      `Keep the name under ${PAGE_LIMITS.name} characters. A first name works best.`,
    );
  }
  if (title.length > PAGE_LIMITS.title) {
    return fail(
      "title",
      `Keep the title under ${PAGE_LIMITS.title} characters.`,
    );
  }
  if (viewerPassword.length < PAGE_LIMITS.viewerPasswordMin) {
    return fail(
      "viewerPassword",
      `Use a password of at least ${PAGE_LIMITS.viewerPasswordMin} characters. Everyone you share the page with will type it.`,
    );
  }
  if (viewerPassword.length > PAGE_LIMITS.viewerPasswordMax) {
    return fail(
      "viewerPassword",
      `Keep the password under ${PAGE_LIMITS.viewerPasswordMax} characters.`,
    );
  }
  if (!isTimeZone(timeZone)) {
    return fail("timeZone", "Pick the time zone to show post times in.");
  }
  if (color === null) {
    return fail("color", "Pick one of the colors shown.");
  }
  return {
    ok: true,
    value: { name, title, viewerPassword, timeZone, color },
  };
}

function fail(field: PageInputField, message: string): Result<never> {
  return { ok: false, error: { field, message } };
}

export const PageInput = { defaultTitle, fromForm, isTimeZone } as const;
