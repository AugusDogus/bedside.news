import { createHmac, timingSafeEqual } from "node:crypto";

// Readers get into a page with its shared password. Entering it sets a cookie
// for that page only, holding an HMAC of the page and its password: it can't
// be forged without the server secret, and changing the password signs every
// reader out. A page with no password (blank) is open to anyone with the link.

const COOKIE_PREFIX = "bn_read_";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

type Readable = { id: string; viewerPassword: string };

// Passwords are compared case-insensitively, ignoring surrounding whitespace.
function normalize(password: string): string {
  return password.trim().toLowerCase();
}

function secret(): string {
  const value = process.env.BETTER_AUTH_SECRET;
  if (!value) {
    throw new Error(
      "BETTER_AUTH_SECRET is not set, so page passwords can't be checked. Set it in .env.local or the Vercel project (generate with: openssl rand -base64 32).",
    );
  }
  return value;
}

function safeEqual(a: string, b: string): boolean {
  return (
    a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))
  );
}

function cookieName(pageId: string): string {
  return `${COOKIE_PREFIX}${pageId}`;
}

function tokenFor(page: Readable): string {
  return createHmac("sha256", secret())
    .update(`read:${page.id}:${normalize(page.viewerPassword)}`)
    .digest("hex");
}

function isOpen(page: Readable): boolean {
  return normalize(page.viewerPassword) === "";
}

function passwordMatches(page: Readable, attempt: string): boolean {
  return (
    !isOpen(page) &&
    safeEqual(normalize(attempt), normalize(page.viewerPassword))
  );
}

function tokenMatches(page: Readable, value: string | undefined): boolean {
  return value !== undefined && safeEqual(value, tokenFor(page));
}

export const Access = {
  isOpen,
  cookieName,
  tokenFor,
  passwordMatches,
  tokenMatches,
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE_SECONDS,
  },
} as const;
