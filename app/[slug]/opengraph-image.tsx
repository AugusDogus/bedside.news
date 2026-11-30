import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BedMark } from "@/lib/bed-mark";
import { PAGE_BACKGROUND, PageColor } from "@/lib/page-color";
import { Pages } from "@/lib/pages";

// A page's link preview card. Shown to anyone a link is sent to, so it carries
// the page's title only, never anything from its updates.
// Centered so iOS, which crops the middle square for share-sheet thumbnails, still shows it whole.
export const alt = "A Bedside News page";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const newsreader = readFile(join(process.cwd(), "assets/newsreader-500.ttf"));

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const page = await Pages.find((await params).slug);
  const title = page?.title ?? "Bedside News";
  const accent = PageColor.spec(page?.color ?? PageColor.default).light;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 120px",
        background: PAGE_BACKGROUND.light,
        color: "#1b1a18",
        fontFamily: "Newsreader",
      }}
    >
      {/* The Home Screen app icon: the mark on the accent color */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 168,
          height: 168,
          borderRadius: 38,
          background: accent.deep,
        }}
      >
        <BedMark size={150} />
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 40,
          fontSize: title.length > 28 ? 64 : 76,
          lineHeight: 1.05,
          textAlign: "center",
        }}
      >
        {title}
      </div>
    </div>,
    {
      ...size,
      fonts: [
        {
          name: "Newsreader",
          data: await newsreader,
          weight: 500,
          style: "normal",
        },
      ],
    },
  );
}
