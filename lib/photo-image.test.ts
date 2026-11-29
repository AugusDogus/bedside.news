import { describe, expect, test } from "bun:test";
import sharp from "sharp";
import { PhotoImage } from "./photo-image";
import { PHOTO_LIMITS } from "./photo-input";

// A landscape JPEG whose EXIF says to rotate it 90° clockwise for display, as
// phones save portrait shots, plus a camera tag standing in for GPS data.
async function sidewaysPhoto(width: number, height: number): Promise<Buffer> {
  return sharp({
    create: { width, height, channels: 3, background: "#7a9a7e" },
  })
    .jpeg()
    .withExif({ IFD0: { Make: "PhoneMaker" } })
    .withMetadata({ orientation: 6 })
    .toBuffer();
}

describe("PhotoImage.encode", () => {
  test("turns the photo upright and shrinks it to the size limit", async () => {
    const result = await PhotoImage.encode(
      await sidewaysPhoto(4000, 3000),
      "a.jpg",
    );
    if (!result.ok) throw new Error(result.error.message);
    // Displayed upright it's 3000 wide by 4000 tall; the long edge is capped.
    expect(result.value).toMatchObject({
      contentType: "image/webp",
      width: 1200,
      height: PHOTO_LIMITS.longEdge,
    });
    const meta = await sharp(result.value.data).metadata();
    expect(meta.format).toBe("webp");
    expect([meta.width, meta.height]).toEqual([1200, PHOTO_LIMITS.longEdge]);
  });

  test("strips EXIF metadata such as camera and location", async () => {
    const result = await PhotoImage.encode(
      await sidewaysPhoto(400, 300),
      "a.jpg",
    );
    if (!result.ok) throw new Error(result.error.message);
    const meta = await sharp(result.value.data).metadata();
    expect(meta.exif).toBeUndefined();
  });

  test("doesn't enlarge small photos", async () => {
    const result = await PhotoImage.encode(
      await sidewaysPhoto(400, 300),
      "a.jpg",
    );
    expect(result.ok && [result.value.width, result.value.height]).toEqual([
      300, 400,
    ]);
  });

  test("returns an error for bytes that aren't an image", async () => {
    const result = await PhotoImage.encode(
      new TextEncoder().encode("not an image"),
      "notes.jpg",
    );
    expect(result).toMatchObject({ ok: false, error: { field: "photos" } });
    expect(!result.ok && result.error.message).toContain("notes.jpg");
  });
});
