// A page someone is setting up at /new before it exists. Anyone can fill it in
// without an account; it's saved in their browser (components/new-page-flow)
// so it survives reloads and the trip through sign-up, Google or an emailed
// sign-in link, and only becomes a page when they publish it.
//
// Everything in it is untrusted until the server checks it with toPublish.
// Pure, so it can be tested and run in the browser.

import { PageInput, type PageSettingsInput } from "@/lib/page-input";
import { POST_LIMITS } from "@/lib/post-limits";
import { PostInput } from "@/lib/post-input";

export const PAGE_DRAFT_STEPS = [
  "who",
  "access",
  "color",
  "update",
  "publish",
] as const;

export type PageDraftStep = (typeof PAGE_DRAFT_STEPS)[number];

export type PageDraft = {
  step: PageDraftStep;
  name: string;
  // Blank means the default, "<name>'s Health Updates".
  title: string;
  viewerPassword: string;
  timeZone: string;
  color: string;
  updateTitle: string;
  updateBody: string;
};

export type PageDraftField = Exclude<keyof PageDraft, "step">;

export type PageDraftError = {
  step: PageDraftStep;
  field: PageDraftField;
  message: string;
};

export type PublishableDraft = {
  settings: PageSettingsInput;
  firstUpdate: { title: string; body: string } | null;
};

type Result<T> = { ok: true; value: T } | { ok: false; error: PageDraftError };

const empty: PageDraft = {
  step: "who",
  name: "",
  title: "",
  viewerPassword: "",
  timeZone: "",
  color: "",
  updateTitle: "",
  updateBody: "",
};

// Room above the real limits so the checks, not the cut, report long text.
const MAX_LENGTH: Record<PageDraftField, number> = {
  name: 200,
  title: 200,
  viewerPassword: 200,
  timeZone: 100,
  color: 40,
  updateTitle: POST_LIMITS.title + 100,
  updateBody: POST_LIMITS.body + 100,
};

const FIELDS = Object.keys(MAX_LENGTH) as PageDraftField[];

function isStep(value: unknown): value is PageDraftStep {
  return PAGE_DRAFT_STEPS.some((step) => step === value);
}

// Reads a stored draft. Unknown or malformed parts are dropped, never trusted.
function parse(raw: unknown): PageDraft {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return empty;
  }
  const source = raw as Record<string, unknown>;
  const draft: PageDraft = {
    ...empty,
    step: isStep(source.step) ? source.step : "who",
  };
  for (const field of FIELDS) {
    const value = source[field];
    if (typeof value === "string") {
      draft[field] = value.slice(0, MAX_LENGTH[field]);
    }
  }
  return draft;
}

// The page fields each step asks for.
const PAGE_FIELDS = {
  who: ["name", "title"],
  access: ["viewerPassword", "timeZone"],
  color: ["color"],
} as const;

function pageError(
  draft: PageDraft,
  step: keyof typeof PAGE_FIELDS,
): PageDraftError | null {
  const error = PageInput.errorIn(draft, PAGE_FIELDS[step]);
  return error && { step, ...error };
}

// The first update is optional: blank is fine, a body without a title isn't.
function updateResult(
  draft: PageDraft,
): Result<PublishableDraft["firstUpdate"]> {
  if (draft.updateTitle.trim() === "" && draft.updateBody.trim() === "") {
    return { ok: true, value: null };
  }
  const form = new FormData();
  form.set("title", draft.updateTitle);
  form.set("body", draft.updateBody);
  const parsed = PostInput.fromForm(form);
  if (parsed.ok) return parsed;
  const field = parsed.error.field === "title" ? "updateTitle" : "updateBody";
  return {
    ok: false,
    error: { step: "update", field, message: parsed.error.message },
  };
}

// What's wrong with the fields on `step`, or null when it can move on.
function stepError(
  step: PageDraftStep,
  draft: PageDraft,
): PageDraftError | null {
  switch (step) {
    case "who":
    case "access":
    case "color":
      return pageError(draft, step);
    case "update": {
      const update = updateResult(draft);
      return update.ok ? null : update.error;
    }
    case "publish":
      return null;
  }
}

// Checks the whole draft before it becomes a page. On failure, says which
// step to send the person back to.
function toPublish(draft: PageDraft): Result<PublishableDraft> {
  for (const step of PAGE_DRAFT_STEPS) {
    const error = stepError(step, draft);
    if (error) return { ok: false, error };
  }
  const settings = PageInput.fromValues(draft);
  if (!settings.ok) {
    const step =
      settings.error.field === "name" || settings.error.field === "title"
        ? "who"
        : settings.error.field === "color"
          ? "color"
          : "access";
    return { ok: false, error: { step, ...settings.error } };
  }
  const update = updateResult(draft);
  if (!update.ok) return update;
  return {
    ok: true,
    value: { settings: settings.value, firstUpdate: update.value },
  };
}

// The steps in order, for "Step 2 of 5".
function position(step: PageDraftStep): number {
  return PAGE_DRAFT_STEPS.indexOf(step) + 1;
}

export const PageDraft = {
  empty,
  steps: PAGE_DRAFT_STEPS,
  parse,
  stepError,
  toPublish,
  position,
} as const;
