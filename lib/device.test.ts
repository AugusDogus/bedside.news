import { describe, expect, test } from "bun:test";
import { Device } from "./device";

const UA = {
  // iOS 26 freezes the OS token at 18_x; only Version/ is real.
  safari26:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1",
  safari18:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1",
  safari16_3:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 16_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.3 Mobile/15E148 Safari/604.1",
  safari16_4:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 16_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Mobile/15E148 Safari/604.1",
  chromeIOS:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/141.0.7390.41 Mobile/15E148 Safari/604.1",
  // iPadOS Safari pretends to be a Mac.
  ipad: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15",
  android:
    "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36",
};

function classify(
  userAgent: string,
  overrides: Partial<Parameters<typeof Device.classify>[0]> = {},
) {
  return Device.classify({
    userAgent,
    maxTouchPoints: 5,
    standalone: false,
    pushSupported: false,
    ...overrides,
  });
}

describe("Device.classify", () => {
  test("iOS 26 Safari gets the ••• menu steps despite the frozen 18_x OS token", () => {
    expect(classify(UA.safari26)).toBe("ios-safari-26");
  });

  test("iOS 16.4 to 18 Safari gets the Share button steps", () => {
    expect(classify(UA.safari18)).toBe("ios-safari-legacy");
    expect(classify(UA.safari16_4)).toBe("ios-safari-legacy");
  });

  test("iOS before 16.4 is told to update instead of installing", () => {
    expect(classify(UA.safari16_3)).toBe("ios-too-old");
  });

  test("other iPhone browsers are sent to Safari", () => {
    expect(classify(UA.chromeIOS)).toBe("ios-other-browser");
  });

  test("iPad detected through its Mac user agent", () => {
    expect(classify(UA.ipad)).toBe("ios-safari-26");
    expect(classify(UA.ipad, { maxTouchPoints: 0, pushSupported: true })).toBe(
      "supported",
    );
  });

  test("installed iPhone app can turn on push directly", () => {
    expect(
      classify(UA.safari26, { standalone: true, pushSupported: true }),
    ).toBe("supported");
  });

  test("Android and desktop depend only on push support", () => {
    expect(classify(UA.android, { pushSupported: true })).toBe("supported");
    expect(classify(UA.android, { pushSupported: false })).toBe("unsupported");
  });
});
