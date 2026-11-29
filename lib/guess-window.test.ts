import { describe, expect, test } from "bun:test";
import { GUESS_LIMIT, GuessWindow } from "./guess-window";
import type { GuessWindow as Window } from "./guess-window";

const start = new Date("2026-11-29T12:00:00Z");
const later = (ms: number) => new Date(start.getTime() + ms);

function failTimes(count: number): Window {
  let window: Window | null = null;
  for (let i = 0; i < count; i++)
    window = GuessWindow.afterFailure(window, start);
  if (window === null) throw new Error("count must be at least 1");
  return window;
}

describe("GuessWindow", () => {
  test("allows guesses until the limit", () => {
    expect(GuessWindow.check(null, start)).toEqual({ ok: true });
    expect(
      GuessWindow.check(failTimes(GUESS_LIMIT.maxFailures - 1), start),
    ).toEqual({ ok: true });
  });

  test("refuses guesses once the limit is reached, until the window ends", () => {
    const window = failTimes(GUESS_LIMIT.maxFailures);
    expect(GuessWindow.check(window, later(60_000))).toEqual({
      ok: false,
      retryAfterMinutes: 14,
    });
    expect(GuessWindow.check(window, later(GUESS_LIMIT.windowMs))).toEqual({
      ok: true,
    });
  });

  test("starts a new window after the old one ends", () => {
    const window = failTimes(GUESS_LIMIT.maxFailures);
    expect(
      GuessWindow.afterFailure(window, later(GUESS_LIMIT.windowMs)),
    ).toEqual({ failures: 1, windowStartedAt: later(GUESS_LIMIT.windowMs) });
  });
});
