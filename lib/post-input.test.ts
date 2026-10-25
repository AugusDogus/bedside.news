import { describe, expect, test } from "bun:test";
import { PostInput } from "./post-input";

describe("PostInput.parseCreate", () => {
  test("accepts title and body, trims them, defaults createdAt and notify", () => {
    expect(
      PostInput.parseCreate({
        title: "  Out of surgery ",
        body: " Went well. ",
      }),
    ).toEqual({
      ok: true,
      value: {
        title: "Out of surgery",
        body: "Went well.",
        createdAt: null,
        notify: false,
      },
    });
  });

  test("parses a backdated time with an explicit timezone", () => {
    const result = PostInput.parseCreate({
      title: "EEG check",
      createdAt: "2026-10-24T14:23:00-05:00",
      notify: true,
    });
    expect(result.ok && result.value.createdAt?.toISOString()).toBe(
      "2026-10-24T19:23:00.000Z",
    );
    expect(result.ok && result.value.notify).toBe(true);
  });

  test("rejects times without a timezone, so 2:23 PM can't silently become UTC", () => {
    const result = PostInput.parseCreate({
      title: "x",
      createdAt: "2026-10-24T14:23:00",
    });
    expect(!result.ok && result.error.field).toBe("createdAt");
  });

  test("rejects unknown fields so typos like 'content' fail loudly", () => {
    const result = PostInput.parseCreate({ title: "x", content: "oops" });
    expect(!result.ok && result.error.field).toBe("content");
  });

  test("requires a title and enforces length limits", () => {
    expect(PostInput.parseCreate({ body: "no title" }).ok).toBe(false);
    expect(PostInput.parseCreate({ title: "a".repeat(141) }).ok).toBe(false);
    expect(
      PostInput.parseCreate({ title: "ok", body: "a".repeat(5001) }).ok,
    ).toBe(false);
  });

  test("rejects wrong types and non-objects", () => {
    expect(PostInput.parseCreate({ title: 5 }).ok).toBe(false);
    expect(PostInput.parseCreate({ title: "x", notify: "yes" }).ok).toBe(false);
    expect(PostInput.parseCreate(["title"]).ok).toBe(false);
    expect(PostInput.parseCreate(null).ok).toBe(false);
  });
});

describe("PostInput.parseUpdate", () => {
  test("accepts any subset of fields", () => {
    expect(PostInput.parseUpdate({ body: "New text" })).toEqual({
      ok: true,
      value: { body: "New text" },
    });
  });

  test("rejects an empty update and an emptied title", () => {
    expect(PostInput.parseUpdate({}).ok).toBe(false);
    expect(PostInput.parseUpdate({ title: "   " }).ok).toBe(false);
  });

  test("does not accept notify on edits", () => {
    const result = PostInput.parseUpdate({ notify: true });
    expect(!result.ok && result.error.field).toBe("notify");
  });
});
