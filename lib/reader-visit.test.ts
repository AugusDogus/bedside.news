import { describe, expect, test } from "bun:test";
import { ReaderVisit } from "./reader-visit";

const HOUR = 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 17, 12);

describe("ReaderVisit.parse", () => {
  test("a reader with no cookie is on their first visit", () => {
    expect(ReaderVisit.parse(undefined, NOW)).toEqual({ kind: "first" });
  });

  test("the same sitting still counts as the first visit", () => {
    expect(ReaderVisit.parse(`first:${NOW - HOUR / 2}`, NOW)).toEqual({
      kind: "first",
      since: NOW - HOUR / 2,
    });
  });

  test("coming back later is a return, until the switch has been explained", () => {
    expect(ReaderVisit.parse(`first:${NOW - 2 * HOUR}`, NOW)).toEqual({
      kind: "returning",
    });
    expect(ReaderVisit.parse("told", NOW)).toEqual({ kind: "settled" });
  });

  test("an unreadable cookie starts over", () => {
    expect(ReaderVisit.parse("first:soon", NOW)).toEqual({ kind: "first" });
    expect(ReaderVisit.parse("garbage", NOW)).toEqual({ kind: "first" });
  });
});

describe("ReaderVisit.order", () => {
  test("first visits read oldest first, later ones newest first", () => {
    expect(ReaderVisit.order({ kind: "first" })).toBe("oldest");
    expect(ReaderVisit.order({ kind: "returning" })).toBe("newest");
    expect(ReaderVisit.order({ kind: "settled" })).toBe("newest");
  });
});

describe("ReaderVisit.cookieAfter", () => {
  test("records when the first visit started, and keeps that time", () => {
    expect(ReaderVisit.cookieAfter({ kind: "first" }, NOW)).toBe(`first:${NOW}`);
    expect(
      ReaderVisit.cookieAfter({ kind: "first", since: NOW - 1000 }, NOW),
    ).toBe(`first:${NOW - 1000}`);
  });

  test("a returning reader has now been told about the switch", () => {
    expect(ReaderVisit.cookieAfter({ kind: "returning" }, NOW)).toBe("told");
    expect(ReaderVisit.cookieAfter({ kind: "settled" }, NOW)).toBe("told");
  });
});
