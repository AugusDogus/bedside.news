import { beforeAll, describe, expect, test } from "bun:test";
import { SubscriptionToken } from "./subscription-token";

beforeAll(() => {
  process.env.BETTER_AUTH_SECRET = "test-secret";
});

const who = { pageId: "page-1", email: "reader@example.com" };

describe("SubscriptionToken", () => {
  test("accepts the token it issued", () => {
    const token = SubscriptionToken.sign("confirm", who);
    expect(SubscriptionToken.verify("confirm", who, token)).toBe(true);
  });

  test("ties the token to one purpose, page and address", () => {
    const token = SubscriptionToken.sign("confirm", who);
    expect(SubscriptionToken.verify("unsubscribe", who, token)).toBe(false);
    expect(
      SubscriptionToken.verify("confirm", { ...who, pageId: "page-2" }, token),
    ).toBe(false);
    expect(
      SubscriptionToken.verify(
        "confirm",
        { ...who, email: "someone@example.com" },
        token,
      ),
    ).toBe(false);
  });

  test("rejects missing or malformed tokens", () => {
    expect(SubscriptionToken.verify("unsubscribe", who, "")).toBe(false);
    expect(SubscriptionToken.verify("unsubscribe", who, "abc")).toBe(false);
  });
});
