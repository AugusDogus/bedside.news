import { describe, expect, test } from "bun:test";
import { PageDraft } from "./page-draft";

const filled = {
  ...PageDraft.empty,
  name: "John",
  viewerPassword: "doe-family",
  timeZone: "America/Chicago",
  color: "plum",
};

describe("PageDraft.parse", () => {
  test("keeps known text fields and drops everything else", () => {
    expect(
      PageDraft.parse({
        name: "John",
        title: 7,
        viewerPassword: "doe-family",
        step: "color",
        extra: "nope",
      }),
    ).toEqual({
      ...PageDraft.empty,
      name: "John",
      viewerPassword: "doe-family",
      step: "color",
    });
  });

  test("falls back to an empty draft for anything that isn't an object", () => {
    expect(PageDraft.parse(null)).toEqual(PageDraft.empty);
    expect(PageDraft.parse("john")).toEqual(PageDraft.empty);
    expect(PageDraft.parse(["john"])).toEqual(PageDraft.empty);
  });

  test("starts over at the first step when the saved step is unknown", () => {
    expect(PageDraft.parse({ step: "billing" }).step).toBe("who");
  });

  test("cuts overlong text so a stored draft stays small", () => {
    const parsed = PageDraft.parse({ updateBody: "a".repeat(20_000) });
    expect(parsed.updateBody.length).toBeLessThan(20_000);
  });
});

describe("PageDraft.stepError", () => {
  test("asks for a name on the first step", () => {
    expect(PageDraft.stepError("who", PageDraft.empty)?.field).toBe("name");
    expect(
      PageDraft.stepError("who", { ...PageDraft.empty, name: "John" }),
    ).toBe(null);
  });

  test("checks the password and time zone together", () => {
    expect(
      PageDraft.stepError("access", { ...filled, viewerPassword: "x" })?.field,
    ).toBe("viewerPassword");
    expect(
      PageDraft.stepError("access", { ...filled, timeZone: "Mars/Olympus" })
        ?.field,
    ).toBe("timeZone");
    expect(PageDraft.stepError("access", filled)).toBe(null);
    expect(
      PageDraft.stepError("access", { ...filled, viewerPassword: "" }),
    ).toBe(null);
  });

  test("lets the first update be skipped, but not half written", () => {
    expect(PageDraft.stepError("update", filled)).toBe(null);
    expect(
      PageDraft.stepError("update", { ...filled, updateBody: "He's awake" })
        ?.field,
    ).toBe("updateTitle");
  });
});

describe("PageDraft.toPublish", () => {
  test("turns a finished draft into page settings without a first update", () => {
    expect(PageDraft.toPublish(filled)).toEqual({
      ok: true,
      value: {
        settings: {
          name: "John",
          title: "John's Health Updates",
          viewerPassword: "doe-family",
          timeZone: "America/Chicago",
          color: "plum",
        },
        firstUpdate: null,
      },
    });
  });

  test("includes the first update when there is one", () => {
    const result = PageDraft.toPublish({
      ...filled,
      updateTitle: " Out of surgery ",
      updateBody: "Everything went as planned.",
    });
    expect(result.ok && result.value.firstUpdate).toEqual({
      title: "Out of surgery",
      body: "Everything went as planned.",
    });
  });

  test("points back to the step that needs fixing", () => {
    const result = PageDraft.toPublish({ ...filled, viewerPassword: "x" });
    expect(result.ok ? null : result.error).toEqual({
      step: "access",
      field: "viewerPassword",
      message: expect.any(String),
    });
  });
});
