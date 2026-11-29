import { describe, expect, test } from "bun:test";
import { Slug } from "./slug";

function firstCandidates(name: string, count: number): string[] {
  const out: string[] = [];
  for (const slug of Slug.candidates(name)) {
    out.push(slug);
    if (out.length === count) break;
  }
  return out;
}

describe("Slug.candidates", () => {
  test("uses the first name, then numbers it", () => {
    expect(firstCandidates("John Doe", 3)).toEqual([
      "john",
      "john-2",
      "john-3",
    ]);
  });

  test("drops accents and punctuation", () => {
    expect(firstCandidates("  Zoë  ", 1)).toEqual(["zoe"]);
    expect(firstCandidates("Mary-Kate Olsen", 1)).toEqual(["mary-kate"]);
    expect(firstCandidates("O'Brien", 1)).toEqual(["o-brien"]);
  });

  test("falls back to page when nothing usable is left", () => {
    expect(firstCandidates("李", 2)).toEqual(["page", "page-2"]);
  });

  test("never offers a reserved name", () => {
    expect(firstCandidates("Login", 2)).toEqual(["login-2", "login-3"]);
  });
});

describe("Slug.parse", () => {
  test("accepts page addresses", () => {
    expect(String(Slug.parse("john"))).toBe("john");
    expect(String(Slug.parse("john-2"))).toBe("john-2");
  });

  test("rejects reserved and malformed segments", () => {
    expect(Slug.parse("api")).toBeNull();
    expect(Slug.parse("John")).toBeNull();
    expect(Slug.parse("john--2")).toBeNull();
    expect(Slug.parse("-john")).toBeNull();
    expect(Slug.parse("a".repeat(41))).toBeNull();
  });
});
