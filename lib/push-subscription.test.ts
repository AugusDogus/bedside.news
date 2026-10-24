import { describe, expect, test } from "bun:test";
import { PushSubscriptionInput } from "./push-subscription";

const valid = {
  endpoint: "https://web.push.apple.com/QGuQyavXutnMei1rNcRhPpw",
  expirationTime: null,
  keys: {
    p256dh:
      "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM",
    auth: "tBHItJI5svbpez7KI4CCXg",
  },
};

describe("PushSubscriptionInput.parse", () => {
  test("accepts a browser subscription and drops extra fields", () => {
    expect(PushSubscriptionInput.parse(valid)).toEqual({
      endpoint: valid.endpoint,
      keys: valid.keys,
    });
  });

  test("rejects non-HTTPS endpoints", () => {
    expect(
      PushSubscriptionInput.parse({
        ...valid,
        endpoint: "http://169.254.169.254/latest",
      }),
    ).toBeNull();
    expect(
      PushSubscriptionInput.parse({ ...valid, endpoint: "not a url" }),
    ).toBeNull();
  });

  test("rejects missing or malformed keys", () => {
    expect(
      PushSubscriptionInput.parse({ endpoint: valid.endpoint }),
    ).toBeNull();
    expect(
      PushSubscriptionInput.parse({
        ...valid,
        keys: { p256dh: "a b", auth: "x" },
      }),
    ).toBeNull();
    expect(PushSubscriptionInput.parse(null)).toBeNull();
  });
});
