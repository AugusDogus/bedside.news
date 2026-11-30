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

  test("accepts endpoints on known push services", () => {
    for (const endpoint of [
      "https://fcm.googleapis.com/fcm/send/abc:def",
      "https://updates.push.services.mozilla.com/wpush/v2/gAAAA",
      "https://web.push.apple.com/QGuQyavXutnMei1rNcRhPpw",
      "https://wns2-par02p.notify.windows.com/w/?token=abc",
    ]) {
      expect(
        PushSubscriptionInput.parse({ ...valid, endpoint })?.endpoint,
      ).toBe(endpoint);
    }
  });

  test("rejects endpoints anywhere else", () => {
    for (const endpoint of [
      "https://example.com/push",
      "https://fcm.googleapis.com.evil.example/x",
      "https://evilfcm.googleapis.com/x",
      "https://notify.windows.com.evil.example/x",
      "https://mozilla.com/x",
      "https://web.push.apple.com:8443/x",
      "https://user:pass@web.push.apple.com/x",
      "https://192.168.0.1/x",
    ]) {
      expect(PushSubscriptionInput.parse({ ...valid, endpoint })).toBeNull();
    }
  });

  test("parseEndpoint checks a bare endpoint the same way", () => {
    expect(PushSubscriptionInput.parseEndpoint(valid.endpoint)).toBe(
      valid.endpoint,
    );
    expect(
      PushSubscriptionInput.parseEndpoint("https://example.com/x"),
    ).toBeNull();
    expect(PushSubscriptionInput.parseEndpoint(42)).toBeNull();
  });
});
