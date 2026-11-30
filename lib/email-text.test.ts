import { describe, expect, test } from "bun:test";
import { EmailText, USER_NAME_MAX } from "./email-text";

describe("EmailText.line", () => {
  test("removes line breaks and other control characters", () => {
    expect(EmailText.line("John\r\nBcc: x@example.com")).toBe(
      "John Bcc: x@example.com",
    );
    expect(EmailText.line("a\u0000b\u0007c\u007fd\u0085e")).toBe("a b c d e");
    expect(EmailText.line("a\u2028b\u2029c")).toBe("a b c");
    expect(EmailText.line("tab\there")).toBe("tab here");
  });

  test("collapses spaces and trims", () => {
    expect(EmailText.line("  John's   updates \n")).toBe("John's updates");
  });

  test("keeps ordinary text, accents and emoji", () => {
    expect(EmailText.line("Zoë's news 💙")).toBe("Zoë's news 💙");
  });
});

describe("EmailText.userName", () => {
  test("cleans the name and caps its length", () => {
    expect(EmailText.userName("  Ann\r\nLee ")).toBe("Ann Lee");
    expect(EmailText.userName("x".repeat(200))).toHaveLength(USER_NAME_MAX);
  });

  test("doesn't split an emoji at the cap", () => {
    const name = "x".repeat(USER_NAME_MAX - 1) + "💙💙";
    const capped = EmailText.userName(name);
    expect(capped).toBe("x".repeat(USER_NAME_MAX - 1) + "💙");
  });
});
