import { beforeAll, describe, expect, test } from "bun:test";
import { Access } from "./access";

beforeAll(() => {
  process.env.BETTER_AUTH_SECRET = "test-secret";
});

const page = { id: "page-1", viewerPassword: "Doe" };

describe("Access", () => {
  test("matches the password case-insensitively, ignoring spaces", () => {
    expect(Access.passwordMatches(page, " doe ")).toBe(true);
    expect(Access.passwordMatches(page, "DOE")).toBe(true);
    expect(Access.passwordMatches(page, "do")).toBe(false);
  });

  test("accepts the cookie it issued for that page only", () => {
    const token = Access.tokenFor(page);
    expect(Access.tokenMatches(page, token)).toBe(true);
    expect(Access.tokenMatches({ ...page, id: "page-2" }, token)).toBe(false);
    expect(Access.tokenMatches(page, undefined)).toBe(false);
  });

  test("signs readers out when the password changes", () => {
    const token = Access.tokenFor(page);
    expect(Access.tokenMatches({ ...page, viewerPassword: "doe" }, token)).toBe(
      true,
    );
    expect(
      Access.tokenMatches({ ...page, viewerPassword: "new-one" }, token),
    ).toBe(false);
  });

  test("opens a page without a password to anyone, and no guess matches it", () => {
    const open = { id: "page-1", viewerPassword: "" };
    expect(Access.isOpen(open)).toBe(true);
    expect(Access.isOpen(page)).toBe(false);
    expect(Access.passwordMatches(open, "")).toBe(false);
    expect(Access.passwordMatches(open, "anything")).toBe(false);
  });

  test("names each page's cookie separately", () => {
    expect(Access.cookieName("a")).not.toBe(Access.cookieName("b"));
  });
});
