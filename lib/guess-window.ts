// The rule for wrong password guesses, kept pure so it can be tested: up to
// MAX_FAILURES wrong guesses per window, after which guesses are refused
// until the window ends.

export const GUESS_LIMIT = { maxFailures: 10, windowMs: 15 * 60 * 1000 };

export type GuessWindow = { failures: number; windowStartedAt: Date };

export type GuessCheck =
  { ok: true } | { ok: false; retryAfterMinutes: number };

function check(window: GuessWindow | null, now: Date): GuessCheck {
  if (window === null) return { ok: true };
  const endsAt = window.windowStartedAt.getTime() + GUESS_LIMIT.windowMs;
  if (now.getTime() >= endsAt || window.failures < GUESS_LIMIT.maxFailures) {
    return { ok: true };
  }
  return {
    ok: false,
    retryAfterMinutes: Math.max(1, Math.ceil((endsAt - now.getTime()) / 60000)),
  };
}

// The window after one more wrong guess.
function afterFailure(window: GuessWindow | null, now: Date): GuessWindow {
  const expired =
    window === null ||
    now.getTime() >= window.windowStartedAt.getTime() + GUESS_LIMIT.windowMs;
  return expired
    ? { failures: 1, windowStartedAt: now }
    : {
        failures: window.failures + 1,
        windowStartedAt: window.windowStartedAt,
      };
}

export const GuessWindow = { check, afterFailure } as const;
