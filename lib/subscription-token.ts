import { createHmac, timingSafeEqual } from "node:crypto";

// Signed links in update emails, so confirming or unsubscribing needs no
// account or page password. Each token covers one purpose, page and address,
// and can't be forged without BETTER_AUTH_SECRET. Tokens don't expire:
// an unsubscribe link has to keep working in every old email.

export type TokenPurpose = "confirm" | "unsubscribe";
export type TokenSubject = { pageId: string; email: string };

function secret(): string {
  const value = process.env.BETTER_AUTH_SECRET;
  if (!value) {
    throw new Error(
      "BETTER_AUTH_SECRET is not set, so email subscription links can't be signed or checked. Set it in .env.local or the Vercel project (generate with: openssl rand -base64 32).",
    );
  }
  return value;
}

function sign(purpose: TokenPurpose, subject: TokenSubject): string {
  return createHmac("sha256", secret())
    .update(`subscription:${purpose}:${subject.pageId}:${subject.email}`)
    .digest("base64url");
}

function verify(
  purpose: TokenPurpose,
  subject: TokenSubject,
  token: string,
): boolean {
  const expected = sign(purpose, subject);
  return (
    token.length === expected.length &&
    timingSafeEqual(Buffer.from(token), Buffer.from(expected))
  );
}

export const SubscriptionToken = { sign, verify } as const;
