import { describe, expect, test } from "bun:test";
import { PinInput } from "./pin-input";

const LINK = "https://example.com/fundraiser";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("PinInput.fromForm", () => {
  test("trims fields and treats an empty post choice as no post", () => {
    expect(
      PinInput.fromForm(
        form({
          title: " Support the family ",
          subtitle: "",
          url: LINK,
          postId: "",
        }),
      ),
    ).toEqual({
      ok: true,
      value: {
        title: "Support the family",
        subtitle: "",
        url: LINK,
        postId: null,
      },
    });
  });

  test("reads the chosen post id", () => {
    const result = PinInput.fromForm(
      form({ title: "x", url: LINK, postId: "88" }),
    );
    expect(result.ok && result.value.postId).toBe(88);
  });

  test("rejects a link that isn't a web address", () => {
    const result = PinInput.fromForm(
      form({ title: "x", url: "javascript:alert(1)", postId: "" }),
    );
    expect(!result.ok && result.error.field).toBe("url");
  });

  test("requires a title", () => {
    const result = PinInput.fromForm(
      form({ title: " ", url: LINK, postId: "" }),
    );
    expect(!result.ok && result.error.field).toBe("title");
  });
});

describe("PinInput.parseApi", () => {
  test("defaults subtitle to empty and postId to null", () => {
    expect(
      PinInput.parseApi({ title: "Support the family", url: LINK }),
    ).toEqual({
      ok: true,
      value: {
        title: "Support the family",
        subtitle: "",
        url: LINK,
        postId: null,
      },
    });
  });

  test("rejects unknown fields", () => {
    const result = PinInput.parseApi({ title: "x", url: LINK, color: "red" });
    expect(!result.ok && result.error.message).toContain("color");
  });

  test("rejects a postId that isn't a positive integer", () => {
    const result = PinInput.parseApi({ title: "x", url: LINK, postId: "88" });
    expect(!result.ok && result.error.field).toBe("postId");
  });
});
