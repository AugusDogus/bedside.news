import { describe, expect, test } from "bun:test";
import { PHOTO_LIMITS, PhotoInput } from "./photo-input";

function file(name: string, type: string, size: number) {
  return { name, type, size };
}

describe("PhotoInput.check", () => {
  test("pairs each photo with its trimmed description", () => {
    const a = file("a.jpg", "image/jpeg", 1000);
    const b = file("b.png", "image/png", 2000);
    expect(PhotoInput.check([a, b], [" Smiling ", ""])).toEqual({
      ok: true,
      value: [
        { file: a, alt: "Smiling" },
        { file: b, alt: "" },
      ],
    });
  });

  test("gives every photo an empty description when none are sent", () => {
    const result = PhotoInput.check([file("a.jpg", "image/jpeg", 1)], []);
    expect(result.ok && result.value[0].alt).toBe("");
  });

  test("rejects HEIC, which the server can't decode", () => {
    const result = PhotoInput.check([file("IMG_1.heic", "image/heic", 10)], []);
    expect(result).toMatchObject({
      ok: false,
      error: { field: "photos" },
    });
    expect(!result.ok && result.error.message).toContain("IMG_1.heic");
  });

  test("rejects a batch larger than one request can carry", () => {
    const half = PHOTO_LIMITS.bytes / 2 + 1;
    const result = PhotoInput.check(
      [file("a.jpg", "image/jpeg", half), file("b.jpg", "image/jpeg", half)],
      [],
    );
    expect(result.ok).toBe(false);
  });

  test("rejects more photos than a post can hold", () => {
    const files = Array.from({ length: PHOTO_LIMITS.perPost + 1 }, (_, i) =>
      file(`${i}.jpg`, "image/jpeg", 1),
    );
    expect(PhotoInput.check(files, []).ok).toBe(false);
  });

  test("rejects descriptions that don't line up with the photos", () => {
    const result = PhotoInput.check(
      [file("a.jpg", "image/jpeg", 1), file("b.jpg", "image/jpeg", 1)],
      ["only one"],
    );
    expect(result).toMatchObject({ ok: false, error: { field: "alt" } });
  });
});

describe("PhotoInput.filesFrom", () => {
  test("skips the empty file browsers send when nothing is picked", () => {
    const data = new FormData();
    data.append("photos", new File([], ""));
    data.append("photos", new File(["x"], "a.jpg", { type: "image/jpeg" }));
    data.append("photos", "not a file");
    expect(PhotoInput.filesFrom(data, "photos").map((f) => f.name)).toEqual([
      "a.jpg",
    ]);
  });
});

describe("PhotoInput.check sizes", () => {
  test("names the one photo that's too big", () => {
    const result = PhotoInput.check(
      [file("huge.jpg", "image/jpeg", PHOTO_LIMITS.bytes + 1)],
      [],
    );
    expect(!result.ok && result.error.message).toContain("huge.jpg");
  });
});
