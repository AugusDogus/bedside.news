import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PAGE_BACKGROUND, PageColor } from "./page-color";

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const css = readFileSync(join(import.meta.dir, "../app/globals.css"), "utf8");
const [lightCss, darkCss] = (() => {
  const start = css.indexOf("[data-page-color=");
  const dark = css.indexOf("@media (prefers-color-scheme: dark)", start);
  return [css.slice(start, dark), css.slice(dark)];
})();

function rule(block: string, color: string): string {
  const start = block.indexOf(`[data-page-color="${color}"]`);
  return start === -1 ? "" : block.slice(start, block.indexOf("}", start));
}

describe("PageColor", () => {
  test("parses only the offered colors", () => {
    expect(PageColor.parse("teal")).toBe("teal");
    expect(PageColor.parse("green")).toBeNull();
    expect(PageColor.parse(undefined)).toBeNull();
  });

  for (const color of PageColor.all) {
    const spec = PageColor.spec(color);

    test(`${color} meets contrast in light and dark mode`, () => {
      for (const mode of ["light", "dark"] as const) {
        const background = PAGE_BACKGROUND[mode];
        expect(contrast(spec[mode].deep, background)).toBeGreaterThanOrEqual(
          4.5,
        );
        expect(contrast(spec[mode].soft, background)).toBeGreaterThanOrEqual(3);
      }
    });

    test(`${color} matches app/globals.css`, () => {
      expect(rule(lightCss, color)).toContain(`--tint: ${spec.light.soft};`);
      expect(rule(lightCss, color)).toContain(
        `--tint-deep: ${spec.light.deep};`,
      );
      expect(rule(darkCss, color)).toContain(`--tint: ${spec.dark.soft};`);
      expect(rule(darkCss, color)).toContain(`--tint-deep: ${spec.dark.deep};`);
    });
  }
});
