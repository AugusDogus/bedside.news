// Where to send someone after they sign in, from a ?next= value. Only paths on
// this site are allowed, so a crafted link can't bounce people elsewhere.

const FALLBACK = "/pages";

function parse(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return FALLBACK;
  // Backslashes and control characters can turn into "//" in some browsers.
  if (/[\\\u0000-\u001f]/.test(raw)) return FALLBACK;
  return raw;
}

// A sign-in or sign-up link that returns to `path` afterwards.
function signInHref(page: "/login" | "/signup", path: string): string {
  return path === FALLBACK ? page : `${page}?next=${encodeURIComponent(path)}`;
}

export const ReturnPath = { fallback: FALLBACK, parse, signInHref } as const;
