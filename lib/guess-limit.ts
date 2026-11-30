import "server-only";
import { db } from "@/db";
import { ClientIp } from "@/lib/client-ip";
import { RateCounter, type RateRule } from "@/lib/rate-counter";

// Limits reader-password guesses on a page, so short passwords can't be
// guessed by brute force. Every attempt is counted before the password is
// compared (lib/rate-counter.ts), so parallel guesses can't skip the count.
//
// - Per page and address: GUESS_LIMIT.perIp attempts per window. A right
//   password resets it.
// - Per page, from every address together: GUESS_LIMIT.perPage wrong
//   passwords, so a guesser spread over many addresses is still stopped.
//   This also stops readers who don't have the password yet, which is the
//   price of keeping the page private.
export const GUESS_LIMIT = {
  perIp: { limit: 10, windowMs: 15 * 60 * 1000 },
  perPage: { limit: 100, windowMs: 60 * 60 * 1000 },
} as const satisfies Record<string, RateRule>;

export type GuessAttempt =
  | { ok: true; ipKey: string; pageKey: string }
  | {
      ok: false;
      scope: "ip" | "page";
      retryAfterMinutes: number;
    };

const pageKey = (pageId: string) => `guess-page:${pageId}`;

// Counts an attempt. Compare the password only when it returns ok.
async function attempt(pageId: string): Promise<GuessAttempt> {
  const ipKey = `guess-ip:${pageId}:${await ClientIp.current()}`;
  const byIp = await RateCounter.hit(db, ipKey, GUESS_LIMIT.perIp);
  if (!byIp.ok) {
    return {
      ok: false,
      scope: "ip",
      retryAfterMinutes: byIp.retryAfterMinutes,
    };
  }
  const byPage = await RateCounter.hit(
    db,
    pageKey(pageId),
    GUESS_LIMIT.perPage,
  );
  if (!byPage.ok) {
    return {
      ok: false,
      scope: "page",
      retryAfterMinutes: byPage.retryAfterMinutes,
    };
  }
  return { ok: true, ipKey, pageKey: pageKey(pageId) };
}

// The password was right: this address starts over, and the attempt doesn't
// count toward the page's wrong passwords.
async function succeeded(
  counted: Extract<GuessAttempt, { ok: true }>,
): Promise<void> {
  await RateCounter.clear(db, counted.ipKey);
  await RateCounter.release(db, counted.pageKey);
}

export const GuessLimit = { attempt, succeeded } as const;
