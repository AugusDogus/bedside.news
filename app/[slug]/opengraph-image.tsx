import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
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
      {/* The Home Screen app icon: Lucide "hospital" (ISC license) on the accent color */}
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
        <svg
          width="96"
          height="96"
          viewBox="0 0 24 24"
          fill="none"
          stroke={PAGE_BACKGROUND.light}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 7v4" />
          <path d="M14 21v-3a2 2 0 0 0-4 0v3" />
          <path d="M14 9h-4" />
          <path d="M18 11h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2" />
          <path d="M18 21V5a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16" />
        </svg>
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
