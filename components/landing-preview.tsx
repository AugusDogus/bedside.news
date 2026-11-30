"use client";

import { Bell, Mail } from "lucide-react";
import { useState } from "react";
import { PagePreview, type PreviewUpdate } from "@/components/page-preview";
import { PageColor } from "@/lib/page-color";

// A sample page on the home page, drawn like the real timeline (app/[slug])
// at phone width. The dots below switch its color, the way an owner would.

const UPDATES: readonly PreviewUpdate[] = [
  {
    time: "Today at 2:14 PM",
    title: "Sitting up and asking for coffee",
    body: "The nurses say his numbers look good this morning. He's tired, but he's himself.",
    photo: false,
  },
  {
    time: "Yesterday at 7:40 PM",
    title: "Out of surgery",
    body: "Everything went as planned. Thank you for all the kind messages.",
    photo: true,
  },
];

export function LandingPreview() {
  const [color, setColor] = useState<PageColor>("teal");

  return (
    <div className="flex flex-col items-center gap-5 pt-10 lg:pt-6">
      <div className="relative w-full max-w-[22rem]">
        <PagePreview
          title="John's Health Updates"
          name="John"
          address="bedside.news/john"
          color={color}
          updates={UPDATES}
        />

        {/* The two ways readers hear about an update */}
        <div className="landing-float absolute -top-14 right-0 w-[15.5rem] rounded-2xl border border-border bg-card/95 p-3 shadow-[0_16px_40px_-20px_rgb(0_0_0/0.4)] backdrop-blur sm:-right-10">
          <div className="flex items-center gap-2 text-[0.7rem] text-muted-foreground">
            <span
              data-page-color={color}
              className="flex size-5 items-center justify-center rounded-md bg-tint-deep text-background transition-colors"
            >
              <Bell className="size-3" strokeWidth={2.5} />
            </span>
            John&apos;s Health Updates
            <span className="ml-auto">now</span>
          </div>
          <p className="mt-1.5 text-[0.8rem] leading-snug font-medium">
            Sitting up and asking for coffee
          </p>
        </div>

        <div className="landing-float landing-float-late absolute -bottom-5 left-2 flex items-center gap-2.5 rounded-2xl border border-border bg-card/95 py-2.5 pr-4 pl-3 shadow-[0_16px_40px_-20px_rgb(0_0_0/0.4)] backdrop-blur sm:-left-10">
          <span className="flex size-7 items-center justify-center rounded-full bg-surface">
            <Mail className="size-3.5 text-muted-foreground" />
          </span>
          <span className="text-[0.75rem] leading-tight">
            <span className="block font-medium">
              New update on John&apos;s page
            </span>
            <span className="text-muted-foreground">hello@bedside.news</span>
          </span>
        </div>
      </div>

      <fieldset className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <legend className="sr-only">Try a page color</legend>
        {PageColor.all.map((option) => (
          <label
            key={option}
            data-page-color={option}
            className="group cursor-pointer"
          >
            <input
              type="radio"
              name="preview-color"
              value={option}
              checked={option === color}
              onChange={() => setColor(option)}
              className="peer sr-only"
            />
            <span className="sr-only">{PageColor.spec(option).label}</span>
            <span
              aria-hidden
              className="block size-6 rounded-full bg-tint-deep ring-offset-2 ring-offset-background transition-[box-shadow,transform] duration-150 ease-out group-active:scale-90 peer-checked:ring-2 peer-checked:ring-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-tint"
            />
          </label>
        ))}
      </fieldset>
      <p className="-mt-2 text-xs text-muted-foreground">
        Every page gets the color its owner picks.
      </p>
    </div>
  );
}
