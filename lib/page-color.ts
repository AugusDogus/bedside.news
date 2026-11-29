// The accent color a page's owner picks. It colors the page's buttons, links
// and timeline, its Home Screen app and its link preview.
//
// Each color has a `deep` shade for buttons and link text (at least 4.5:1
// against the background) and a `soft` shade for dots and large type (at
// least 3:1), in light and dark mode. app/globals.css has the same values as
// CSS variables under [data-page-color]; lib/page-color.test.ts keeps the two
// in sync and checks the contrast.

export const PAGE_COLORS = [
  "blue",
  "teal",
  "sage",
  "plum",
  "rose",
  "coral",
  "amber",
  "slate",
] as const;

export type PageColor = (typeof PAGE_COLORS)[number];

type Shades = { deep: string; soft: string };

export type PageColorSpec = {
  label: string;
  light: Shades;
  dark: Shades;
};

// The page backgrounds these shades are measured against.
export const PAGE_BACKGROUND = { light: "#f8f7f4", dark: "#1b1a19" } as const;

const SPECS: Record<PageColor, PageColorSpec> = {
  blue: {
    label: "Blue",
    light: { deep: "#2e4d7b", soft: "#5f82b5" },
    dark: { deep: "#b6cbea", soft: "#86a6d6" },
  },
  teal: {
    label: "Teal",
    light: { deep: "#1d5a57", soft: "#3f8a86" },
    dark: { deep: "#a6d5d0", soft: "#6fb7b1" },
  },
  sage: {
    label: "Sage",
    light: { deep: "#3d5841", soft: "#6f8f72" },
    dark: { deep: "#b8cfb8", soft: "#9cb89d" },
  },
  plum: {
    label: "Plum",
    light: { deep: "#5a3d6d", soft: "#8c6ca3" },
    dark: { deep: "#d7c3e4", soft: "#b499c8" },
  },
  rose: {
    label: "Rose",
    light: { deep: "#7b3a52", soft: "#b06c86" },
    dark: { deep: "#eec4d2", soft: "#d699ae" },
  },
  coral: {
    label: "Coral",
    light: { deep: "#8a3e2a", soft: "#c2684d" },
    dark: { deep: "#f1c5b7", soft: "#e19780" },
  },
  amber: {
    label: "Amber",
    light: { deep: "#6b4c10", soft: "#a57a2c" },
    dark: { deep: "#ebd4a5", soft: "#d1ab66" },
  },
  slate: {
    label: "Slate",
    light: { deep: "#38424e", soft: "#6e7a89" },
    dark: { deep: "#cdd4dd", soft: "#a0abb8" },
  },
};

// New pages start blue, the same accent the rest of Bedside News uses.
const DEFAULT: PageColor = "blue";

function isPageColor(value: unknown): value is PageColor {
  return (
    typeof value === "string" &&
    (PAGE_COLORS as readonly string[]).includes(value)
  );
}

// Reads a stored or submitted color. Unknown values are null so callers
// decide: forms report an error, stored rows fall back to the default.
function parse(value: unknown): PageColor | null {
  return isPageColor(value) ? value : null;
}

function spec(color: PageColor): PageColorSpec {
  return SPECS[color];
}

export const PageColor = {
  all: PAGE_COLORS,
  default: DEFAULT,
  parse,
  spec,
} as const;
