import { describe, expect, test } from "bun:test";
import { ReturnPath } from "./return-path";

describe("ReturnPath.parse", () => {
  test("keeps paths on this site", () => {
    expect(ReturnPath.parse("/john/settings")).toBe("/john/settings");
    expect(ReturnPath.parse("/invite/abc?x=1")).toBe("/invite/abc?x=1");
  });

  test("falls back for missing values and other sites", () => {
    expect(ReturnPath.parse(null)).toBe("/pages");
    expect(ReturnPath.parse("")).toBe("/pages");
    expect(ReturnPath.parse("https://evil.example")).toBe("/pages");
    expect(ReturnPath.parse("//evil.example")).toBe("/pages");
    expect(ReturnPath.parse("/\\evil.example")).toBe("/pages");
    expect(ReturnPath.parse("/\tevil")).toBe("/pages");
  });
});

describe("ReturnPath.signInHref", () => {
  test("omits next for the default destination", () => {
    expect(ReturnPath.signInHref("/login", "/pages")).toBe("/login");
  });

  test("encodes the return path", () => {
    expect(ReturnPath.signInHref("/signup", "/invite/a b")).toBe(
      "/signup?next=%2Finvite%2Fa%20b",
    );
  });
});
