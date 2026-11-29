import { describe, expect, test } from "bun:test";
import { UpdateEmail } from "./update-email";

const page = { title: "John's updates", link: "https://bedside.news/john" };

describe("UpdateEmail", () => {
  test("confirmation names the page and the confirm link", () => {
    const email = UpdateEmail.confirmation(
      page,
      "https://bedside.news/john/subscribe/confirm?x",
    );
    expect(email.subject).toBe("Confirm email updates for John's updates");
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
});
