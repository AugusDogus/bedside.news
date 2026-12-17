// Which visit this is for a reader of a page, kept in a cookie scoped to the
// page's path. A first-time reader gets the story from the start (oldest
// first). When they come back, the timeline switches to newest first so the
// latest news is on top, and a callout explains the switch once.

export type TimelineOrder = "newest" | "oldest";

export type ReaderVisit =
  // `since` is when the first visit began, once recorded.
  | { kind: "first"; since?: number }
  // Back after the first visit; the switch to newest first isn't explained yet.
  | { kind: "returning" }
  // The switch has been explained.
  | { kind: "settled" };

const COOKIE = "reader_visit";

// Reloads and clicks within this long of arriving are still the first visit.
const FIRST_VISIT_MS = 60 * 60 * 1000;

function parse(value: string | undefined, now: number): ReaderVisit {
  if (value === "told") return { kind: "settled" };
  const since = /^first:(\d+)$/.exec(value ?? "")?.[1];
  if (since === undefined) return { kind: "first" };
  const start = Number(since);
  return now - start < FIRST_VISIT_MS
    ? { kind: "first", since: start }
    : { kind: "returning" };
}

function order(visit: ReaderVisit): TimelineOrder {
  return visit.kind === "first" ? "oldest" : "newest";
}

// The cookie value to store once this visit has been shown.
function cookieAfter(visit: ReaderVisit, now: number): string {
  return visit.kind === "first" ? `first:${visit.since ?? now}` : "told";
}

export const ReaderVisit = { COOKIE, parse, order, cookieAfter } as const;
