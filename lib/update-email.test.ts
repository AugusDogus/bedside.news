import { describe, expect, test } from "bun:test";
import { UpdateEmail } from "./update-email";

const page = { title: "John's updates", link: "https://bedside.news/john" };

describe("UpdateEmail", () => {
  test("confirmation names the page in the body only, with the confirm link", () => {
    const email = UpdateEmail.confirmation(
      page,
      "https://bedside.news/john/subscribe/confirm?x",
    );
    expect(email.subject).toBe("Confirm your Bedside News email updates");
    expect(email.text).toContain("when John's updates has a new update");
    expect(email.text).toContain(
      "https://bedside.news/john/subscribe/confirm?x",
    );
    expect(email.text).toContain("ignore this email");
  });

  test("new update names the page, the title and both links", () => {
    const email = UpdateEmail.newUpdate(
      page,
      "  Out of surgery  ",
      "https://bedside.news/john/unsubscribe?x",
    );
    expect(email.subject).toBe("New update on John's updates: Out of surgery");
    expect(email.text).toContain("https://bedside.news/john");
    expect(email.text).toContain("https://bedside.news/john/unsubscribe?x");
    // The update itself stays behind the page password.
    expect(email.text).toContain("page's password");
  });

  test("keeps typed titles to one line", () => {
    const sneaky = { ...page, title: "John\r\nBcc: x@example.com" };
    const email = UpdateEmail.newUpdate(sneaky, "Out\nof surgery", "u");
    expect(email.subject).toBe(
      "New update on John Bcc: x@example.com: Out of surgery",
    );
    expect(email.text).toStartWith(
      "There's a new update on John Bcc: x@example.com: Out of surgery\n",
    );
    const confirm = UpdateEmail.confirmation(sneaky, "c");
    expect(confirm.text).toContain("when John Bcc: x@example.com has");
  });
});
