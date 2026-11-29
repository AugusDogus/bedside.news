// A page's address: bedside.news/<slug>. Named after the person's first name,
// numbered only when that's taken (john, john-2, john-3, ...).

export type Slug = string & { readonly __brand: "Slug" };

const MAX_LENGTH = 40;

// First path segments the app itself uses, plus names that would confuse
// people or browsers if a page took them.
const RESERVED = new Set([
  "about",
  "account",
  "admin",
  "api",
  "app",
  "app-icon",
  "apple-touch-icon.png",
  "blog",
  "dashboard",
  "demo",
  "favicon.ico",
  "help",
  "icon.svg",
  "icons",
  "invite",
  "login",
  "logout",
  "manifest.webmanifest",
  "new",
  "opengraph-image",
  "pages",
  "photos",
  "pricing",
  "privacy",
  "robots.txt",
  "settings",
  "signin",
  "signup",
  "sitemap.xml",
  "support",
  "sw.js",
  "terms",
  "twitter-image",
  "www",
]);

const PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Lowercase letters, digits and single hyphens, from the first word of a name.
// Accents are dropped (Zoë → zoe). Null when nothing usable is left.
function base(name: string): string | null {
  const firstWord = name.trim().split(/\s+/)[0] ?? "";
  const ascii = firstWord
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_LENGTH)
    .replace(/-+$/, "");
  return ascii === "" ? null : ascii;
}

// Parses a slug from a URL segment. Null for anything a page can't have.
function parse(raw: string): Slug | null {
  return raw.length <= MAX_LENGTH && PATTERN.test(raw) && !RESERVED.has(raw)
    ? (raw as Slug)
    : null;
}

// Addresses to try for a new page, in order. Reserved names start at -2.
function* candidates(name: string): Generator<Slug> {
  const root = base(name) ?? "page";
  if (!RESERVED.has(root)) yield root as Slug;
  for (let n = 2; ; n++) yield `${root}-${n}` as Slug;
}

export const Slug = { parse, candidates } as const;
