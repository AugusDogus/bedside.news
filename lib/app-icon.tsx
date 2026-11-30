import { ImageResponse } from "next/og";
import { PAGE_BACKGROUND, PageColor } from "@/lib/page-color";

// Home Screen and notification icons: the Lucide "hospital" glyph (ISC
// license) on the page's color. Square and full-bleed, since iOS and Android
// round the corners themselves.

// "favicon" is the browser tab icon: small, with its own rounded corners and a
// heavier stroke so the glyph survives at 16 to 32 pixels.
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
  // Maskable icons get cropped to a circle, so the glyph stays in the middle.
  const glyph = Math.round(
    size * (variant === "maskable" ? 0.42 : favicon ? 0.66 : 0.54),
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
      <svg
        width={glyph}
        height={glyph}
        viewBox="0 0 24 24"
        fill="none"
        stroke={PAGE_BACKGROUND.light}
        strokeWidth={favicon ? "2.5" : "2"}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 7v4" />
        <path d="M14 21v-3a2 2 0 0 0-4 0v3" />
        <path d="M14 9h-4" />
        <path d="M18 11h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2" />
        <path d="M18 21V5a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16" />
      </svg>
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
