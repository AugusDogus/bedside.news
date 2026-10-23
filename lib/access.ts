import { createHash, timingSafeEqual } from "node:crypto";

// Viewers can read updates. Posters can also publish them.
export type Role = "viewer" | "poster";

// Passwords are compared case-insensitively, ignoring surrounding whitespace.
const VIEWER_PASSWORD = "doe";

const COOKIE_NAME = "nh_access";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

function normalize(password: string): string {
  return password.trim().toLowerCase();
}

// Set in Vercel. When unset, nobody can post.
function posterPassword(): string | null {
  const value = normalize(process.env.POST_PASSWORD ?? "");
  return value === "" ? null : value;
}

function passwordFor(role: Role): string | null {
  return role === "viewer" ? VIEWER_PASSWORD : posterPassword();
}

// The cookie holds a hash of the role and its password, so it can't be forged
// without knowing the password, and changing a password signs that role out.
function tokenFor(role: Role): string | null {
  const password = passwordFor(role);
  if (password === null) return null;
  return createHash("sha256")
    .update(`bedside-news:${role}:${password}`)
    .digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  return (
    a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))
  );
}

function roleForPassword(input: string): Role | null {
  const attempt = normalize(input);
  const poster = posterPassword();
  if (poster !== null && safeEqual(attempt, poster)) return "poster";
  if (safeEqual(attempt, VIEWER_PASSWORD)) return "viewer";
  return null;
}

function roleFromToken(value: string | undefined): Role | null {
  if (value === undefined) return null;
  for (const role of ["poster", "viewer"] as const) {
    const token = tokenFor(role);
    if (token !== null && safeEqual(value, token)) return role;
  }
  return null;
}

export const Access = {
  cookieName: COOKIE_NAME,
  tokenFor,
  roleForPassword,
  roleFromToken,
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE_SECONDS,
  },
} as const;
