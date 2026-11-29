import { describe, expect, test } from "bun:test";
import { EmailAddress } from "./email-address";

describe("EmailAddress.parse", () => {
  test("trims and lowercases a plausible address", () => {
    expect(String(EmailAddress.parse("  Reader@Example.COM "))).toBe(
      "reader@example.com",
    );
  });

  test("rejects things that can't be an address", () => {
    for (const raw of ["", "reader", "reader@", "@example.com", "a b@c.com"]) {
      expect(EmailAddress.parse(raw)).toBeNull();
    }
    expect(EmailAddress.parse(`${"a".repeat(250)}@example.com`)).toBeNull();
  });
});
