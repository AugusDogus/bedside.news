import { PHOTO_LIMITS } from "@/lib/photo-input";

// Browser-side: shrinks picked photos before they're sent, so a few phone
// photos fit in one upload. The server checks and re-encodes them again.

type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

async function shrink(file: File): Promise<Result<File, string>> {
  let bitmap: ImageBitmap;
  try {
    // Applies the photo's EXIF rotation, so portrait shots stay upright.
    bitmap = await createImageBitmap(file);
  } catch {
    return {
      ok: false,
      error: `${file.name} couldn't be opened as a photo in this browser. Nothing was posted. Try saving it as a JPEG first.`,
    };
  }
  const scale = Math.min(
    1,
    PHOTO_LIMITS.longEdge / Math.max(bitmap.width, bitmap.height),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
  if (blob === null) {
    return {
      ok: false,
      error: `${file.name} couldn't be prepared for upload. Nothing was posted. Try again, or try a different photo.`,
    };
  }
  const name = `${file.name.replace(/\.[^.]*$/, "") || "photo"}.jpg`;
  return { ok: true, value: new File([blob], name, { type: "image/jpeg" }) };
}

// A copy of the form with every file under `field` shrunk to a JPEG.
async function prepare(
  formData: FormData,
  field: string,
): Promise<Result<FormData, string>> {
  const prepared = new FormData();
  for (const [key, value] of formData.entries()) {
    if (key !== field) prepared.append(key, value);
  }
  for (const value of formData.getAll(field)) {
    if (!(value instanceof File) || value.size === 0) continue;
    const shrunk = await shrink(value);
    if (!shrunk.ok) return shrunk;
    prepared.append(field, shrunk.value);
  }
  return { ok: true, value: prepared };
}

export const PhotoUpload = { prepare } as const;
