import { describe, expect, test } from "bun:test";
import { SmsText } from "./sms-text";

describe("SmsText", () => {
  test("confirmation fits in one SMS segment", () => {
    expect(SmsText.confirmation.length).toBeLessThanOrEqual(160);
  });

  test("new update names the brand, links the site, and explains opt-out", () => {
    expect(SmsText.newUpdate("Out of surgery")).toBe(
      "John's Health Updates: New update: Out of surgery. Read it at https://bedside.news Reply STOP to opt out.",
    );
  });

  test("straightens curly quotes so the text stays GSM-7", () => {
    expect(SmsText.newUpdate("Doctor’s “update”")).toContain(
      `Doctor's "update"`,
    );
  });
});
