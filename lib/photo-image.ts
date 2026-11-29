import sharp from "sharp";
import { PHOTO_LIMITS, type PhotoInputError } from "@/lib/photo-input";

// Re-encodes an uploaded photo for the site: turned upright, resized, and saved
// as WebP. sharp drops all metadata unless asked to keep it, so GPS location
// and camera details never reach the database.

export type EncodedPhoto = {
  data: Buffer;
  contentType: "image/webp";
  width: number;
  height: number;
};

type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

async function encode(
  bytes: Uint8Array,
  name: string,
): Promise<Result<EncodedPhoto, PhotoInputError>> {
  try {
    const { data, info } = await sharp(bytes)
      .rotate()
      .resize({
        width: PHOTO_LIMITS.longEdge,
        height: PHOTO_LIMITS.longEdge,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
    return {
      ok: true,
      value: {
        data,
        contentType: "image/webp",
        width: info.width,
        height: info.height,
      },
    };
  } catch (error) {
    console.error(
      `PhotoImage.encode: decoding ${name || "photo"} failed`,
      error,
    );
    return {
      ok: false,
      error: {
        field: "photos",
        message: `${name || "A photo"} couldn't be read as an image, so nothing was saved. It may be damaged; try exporting it again as a JPEG.`,
      },
    };
  }
}

export const PhotoImage = { encode } as const;
