import { describe, expect, test } from "bun:test";
import { PageInput } from "./page-input";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const valid = {
  name: "John",
  title: "",
  viewerPassword: "Doe123",
  timeZone: "America/Chicago",
};

describe("PageInput.fromForm", () => {
  test("trims fields and fills in the default title", () => {
    expect(PageInput.fromForm(form({ ...valid, name: "  John " }))).toEqual({
      ok: true,
      value: {
        name: "John",
        title: "John's Health Updates",
        viewerPassword: "Doe123",
        timeZone: "America/Chicago",
        color: "blue",
      },
    });
  });

  test("keeps a picked color and rejects one that isn't offered", () => {
    const picked = PageInput.fromForm(form({ ...valid, color: "plum" }));
    expect(picked.ok && picked.value.color).toBe("plum");
    const unknown = PageInput.fromForm(form({ ...valid, color: "green" }));
    expect(unknown.ok ? null : unknown.error.field).toBe("color");
  });

  test("keeps a custom title", () => {
    const result = PageInput.fromForm(form({ ...valid, title: "Baby news" }));
    expect(result.ok && result.value.title).toBe("Baby news");
  });

  test("points at the field that needs fixing", () => {
    const field = (fields: Record<string, string>) => {
      const result = PageInput.fromForm(form({ ...valid, ...fields }));
      return result.ok ? null : result.error.field;
    };
    expect(field({ name: " " })).toBe("name");
    expect(field({ name: "x".repeat(61) })).toBe("name");
    expect(field({ title: "x".repeat(81) })).toBe("title");
    expect(field({ viewerPassword: "ab" })).toBe("viewerPassword");
    expect(field({ viewerPassword: "abcde" })).toBe("viewerPassword");
    expect(field({ viewerPassword: "abcdef" })).toBe(null);
    expect(field({ viewerPassword: "x".repeat(101) })).toBe("viewerPassword");
    expect(field({ timeZone: "Mars/Olympus" })).toBe("timeZone");
    expect(field({ timeZone: "" })).toBe("timeZone");
  });

  test("allows no password, so anyone with the link can read", () => {
    const open = PageInput.fromForm(form({ ...valid, viewerPassword: "  " }));
    expect(open.ok && open.value.viewerPassword).toBe("");
  });

  test("keeps a page's older short password only while it's unchanged", () => {
    const editing = { currentPassword: "Doe" };
    const saved = PageInput.fromForm(
      form({ ...valid, viewerPassword: " Doe " }),
      editing,
    );
    expect(saved.ok && saved.value.viewerPassword).toBe("Doe");
    const changed = PageInput.fromForm(
      form({ ...valid, viewerPassword: "Dot" }),
      editing,
    );
    expect(changed.ok ? null : changed.error.field).toBe("viewerPassword");
    expect(
      PageInput.fromForm(form({ ...valid, viewerPassword: "Doe" })).ok,
    ).toBe(false);
  });
});
