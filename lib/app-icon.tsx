import { ImageResponse } from "next/og";
import { BedMark } from "@/lib/bed-mark";
import { PageColor } from "@/lib/page-color";

// Home Screen and notification icons: the Bedside News mark (lib/bed-mark) on
// the page's color. Square and full-bleed, since iOS and Android round the
// corners themselves.

// "favicon" is the browser tab icon: small, with its own rounded corners and
// the mark filling it so it survives at 16 to 32 pixels.
export const APP_ICON_VARIANTS = [
  "192",
  "512",
  "maskable",
  "apple",
  "favicon",
] as const;
export type AppIconVariant = (typeof APP_ICON_VARIANTS)[number];

const SIZES: Record<AppIconVariant, number> = {
  "192": 192,
  "512": 512,
  maskable: 512,
  apple: 180,
  favicon: 64,
};

function isVariant(value: string): value is AppIconVariant {
  return (APP_ICON_VARIANTS as readonly string[]).includes(value);
}

function parseVariant(value: string): AppIconVariant | null {
  return isVariant(value) ? value : null;
}

function response(variant: AppIconVariant, color: PageColor): ImageResponse {
  const size = SIZES[variant];
  const favicon = variant === "favicon";
  // Maskable icons get cropped to a circle, so the mark stays in the middle.
  // The tab icon is tiny, so the mark fills its tile.
  const glyph = Math.round(
    size * (variant === "maskable" ? 0.66 : favicon ? 1 : 0.9),
  );
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: PageColor.spec(color).light.deep,
        borderRadius: favicon ? size * 0.22 : 0,
      }}
    >
      <BedMark size={glyph} />
    </div>,
    {
      width: size,
      height: size,
      headers: { "Cache-Control": "public, max-age=3600" },
    },
  );
}

// Manifest entries for the icons under `base` ("" for the product, "/john"
// for a page).
function manifestIcons(base: string) {
  return [
    {
      src: `${base}/app-icon/192`,
      sizes: "192x192",
      type: "image/png",
      purpose: "any" as const,
    },
    {
      src: `${base}/app-icon/512`,
      sizes: "512x512",
      type: "image/png",
      purpose: "any" as const,
    },
    {
      src: `${base}/app-icon/maskable`,
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable" as const,
    },
  ];
}

export const AppIcon = { parseVariant, response, manifestIcons } as const;
