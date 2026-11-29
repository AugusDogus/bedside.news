import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The product's link preview card. Page links get their own (app/[slug]).
// Centered so iOS, which crops the middle square for share-sheet thumbnails, still shows it whole.
export const alt = "Bedside News";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const newsreader = readFile(join(process.cwd(), "assets/newsreader-500.ttf"));

export default async function Image() {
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
        background: "#f7f7f4",
        color: "#161816",
        fontFamily: "Newsreader",
      }}
    >
      {/* The Home Screen app icon: Lucide "hospital" (ISC license) on sage */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 168,
          height: 168,
          borderRadius: 38,
          background: "#3d5841",
        }}
      >
        <svg
          width="96"
          height="96"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#f7f7f4"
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
          flexDirection: "column",
          alignItems: "center",
          marginTop: 40,
          fontSize: 76,
          lineHeight: 1.05,
        }}
      >
        <span>Bedside News</span>
        <span style={{ color: "#6f8f72", fontSize: 44, marginTop: 16 }}>
          Updates on someone you love, in one place
        </span>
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
