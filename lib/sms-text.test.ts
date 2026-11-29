import { describe, expect, test } from "bun:test";
import { SmsText } from "./sms-text";

const page = {
  title: "John's Health Updates",
  link: "https://bedside.news/john",
};

describe("SmsText", () => {
  test("confirmation names the brand and the page, and explains opt-out", () => {
    expect(SmsText.confirmation(page)).toBe(
      "Bedside News: You'll get a text when John's Health Updates has a new update. Msg freq varies. Msg&data rates may apply. Reply HELP for help, STOP to cancel all texts.",
    );
  });

  test("new update names the brand and page, links it, and explains opt-out", () => {
    expect(SmsText.newUpdate(page, "Out of surgery")).toBe(
      "Bedside News: New update on John's Health Updates: Out of surgery. Read it at https://bedside.news/john Reply STOP to opt out.",
    );
  });

  test("straightens curly quotes so the text stays GSM-7", () => {
    expect(SmsText.newUpdate(page, "Doctor’s “update”")).toContain(
      `Doctor's "update"`,
    );
    expect(SmsText.confirmation({ ...page, title: "Ana’s Updates" })).toContain(
      "Ana's Updates",
    );
  });
});
