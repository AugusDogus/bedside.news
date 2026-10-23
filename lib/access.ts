import { createHash, timingSafeEqual } from "node:crypto";

// Shared site password. Compared case-insensitively and ignoring surrounding whitespace.
const PASSWORD = "doe";

const COOKIE_NAME = "nh_access";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

// The cookie holds a hash derived from the password, so it can't be forged
// without knowing the password, and changing the password signs everyone out.
const TOKEN = createHash("sha256")
  .update(`bedside-news:${PASSWORD}`)
  .digest("hex");

function isPasswordCorrect(input: string): boolean {
  return input.trim().toLowerCase() === PASSWORD;
}

function isTokenValid(value: string | undefined): boolean {
  if (value === undefined || value.length !== TOKEN.length) return false;
  return timingSafeEqual(Buffer.from(value), Buffer.from(TOKEN));
}

export const Access = {
  cookieName: COOKIE_NAME,
  token: TOKEN,
  isPasswordCorrect,
  isTokenValid,
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE_SECONDS,
  },
} as const;
