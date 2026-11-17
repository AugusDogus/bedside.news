// Checks on uploaded photos before they're decoded, shared by the post form
// and the /api/posts endpoints. Pure: no image decoding or database access.

export const PHOTO_LIMITS = {
  // Vercel rejects request bodies over 4.5 MB, so one upload stays under that.
  bytes: 4 * 1024 * 1024,
  perPost: 6,
  alt: 300,
  // Photos are resized so their long edge is at most this many pixels.
  longEdge: 1600,
} as const;

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

// What the timeline needs to show a photo; the image itself is served by /photos/[id].
export type PhotoMeta = {
  id: number;
  postId: number;
  width: number;
  height: number;
  alt: string;
};

export type PhotoInputError = { field: "photos" | "alt"; message: string };

// The parts of a File the checks look at.
export type PhotoFile = { name: string; type: string; size: number };

type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

function isAllowedType(type: string): boolean {
  return (PHOTO_TYPES as readonly string[]).includes(type);
}

function checkFile(file: PhotoFile): PhotoInputError | null {
  if (!isAllowedType(file.type)) {
    const label = file.name || "That file";
    return {
      field: "photos",
      message: `${label} isn't a JPEG, PNG or WebP photo (it's ${file.type || "an unknown type"}). Nothing was saved. Save it as a JPEG and try again.`,
    };
  }
  if (file.size > PHOTO_LIMITS.bytes) {
    return {
      field: "photos",
      message: `${file.name || "A photo"} is over ${PHOTO_LIMITS.bytes / 1024 / 1024} MB. Nothing was saved. Try a smaller copy of it.`,
    };
  }
  return null;
}

function checkAlt(alt: string): PhotoInputError | null {
  return alt.length > PHOTO_LIMITS.alt
    ? {
        field: "alt",
        message: `Keep each photo description under ${PHOTO_LIMITS.alt} characters.`,
      }
    : null;
}

// Checks a batch of photos and their descriptions (one per photo, or none).
function check<F extends PhotoFile>(
  files: F[],
  alts: string[],
): Result<{ file: F; alt: string }[], PhotoInputError> {
  if (files.length > PHOTO_LIMITS.perPost) {
    return {
      ok: false,
      error: {
        field: "photos",
        message: `A post can have up to ${PHOTO_LIMITS.perPost} photos. Nothing was saved. Pick fewer and try again.`,
      },
    };
  }
  if (alts.length > 0 && alts.length !== files.length) {
    return {
      ok: false,
      error: {
        field: "alt",
        message: `Send one "alt" per photo, in the same order, or none. Got ${alts.length} for ${files.length} photo(s).`,
      },
    };
  }
  const checked: { file: F; alt: string }[] = [];
  for (const [index, file] of files.entries()) {
    const alt = (alts[index] ?? "").trim();
    const error = checkFile(file) ?? checkAlt(alt);
    if (error) return { ok: false, error };
    checked.push({ file, alt });
  }
  const total = files.reduce((sum, file) => sum + file.size, 0);
  if (total > PHOTO_LIMITS.bytes) {
    return {
      ok: false,
      error: {
        field: "photos",
        message: `These photos add up to more than ${PHOTO_LIMITS.bytes / 1024 / 1024} MB. Nothing was saved. Pick fewer or smaller photos.`,
      },
    };
  }
  return { ok: true, value: checked };
}

// Non-empty files under `name`. Browsers send an empty file when none is picked.
function filesFrom(formData: FormData, name: string): File[] {
  return formData
    .getAll(name)
    .filter((value): value is File => value instanceof File && value.size > 0);
}

function stringsFrom(formData: FormData, name: string): string[] {
  return formData
    .getAll(name)
    .filter((value): value is string => typeof value === "string");
}

export const PhotoInput = { check, filesFrom, stringsFrom } as const;
