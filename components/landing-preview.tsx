"use client";

import { Bell, Mail } from "lucide-react";
import { useState } from "react";
import { PageColor } from "@/lib/page-color";

// A sample page on the home page, drawn like the real timeline (app/[slug])
// at phone width. The dots below switch its color, the way an owner would.

const UPDATES = [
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
] as const;

export function LandingPreview() {
  const [color, setColor] = useState<PageColor>("teal");

  return (
    <div className="flex flex-col items-center gap-5 pt-10 lg:pt-6">
      <div className="relative w-full max-w-[22rem]">
        <div
          data-page-color={color}
          className="overflow-hidden rounded-[2rem] border border-border bg-background shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)]"
        >
          <div className="flex h-12 items-center justify-between border-b border-border px-5">
            <span className="font-serif text-[0.95rem] font-medium">
              John&apos;s Health Updates
            </span>
            <span className="text-xs text-muted-foreground">
              bedside.news/john
            </span>
          </div>

          <div className="px-5 pt-6 pb-2">
            <p className="font-serif text-[2rem] leading-[1.02] font-medium">
              How <span className="text-tint transition-colors">John</span> is
              doing.
            </p>
            <div className="mt-3 flex gap-4 text-[0.8rem] text-tint-deep/80 underline decoration-1 underline-offset-[0.2em]">
              <span>Get notifications</span>
              <span>Get an email</span>
            </div>
          </div>

          <ol className="relative mt-5 px-5 pb-6">
            <div
              aria-hidden
              className="timeline-spine absolute top-0 bottom-0 left-[25px]"
            />
            {UPDATES.map((update) => (
              <li key={update.title} className="relative pb-7 pl-8 last:pb-1">
                <span
                  aria-hidden
                  className="absolute top-[0.3rem] left-0 size-2.5 rounded-full bg-tint shadow-[0_0_0_4px_color-mix(in_srgb,var(--tint)_16%,transparent)] transition-colors"
                />
                <p className="text-xs font-semibold text-muted-foreground">
                  {update.time}
                </p>
                <p className="mt-1.5 font-serif text-[1.2rem] leading-tight font-medium">
                  {update.title}
                </p>
                <p className="mt-1.5 font-serif text-[0.9rem] leading-[1.55] text-ink-soft">
                  {update.body}
                </p>
                {update.photo && <PhotoPlaceholder />}
              </li>
            ))}
          </ol>
        </div>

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

// Stands in for a family photo: soft window light, no stock image.
function PhotoPlaceholder() {
  return (
    <div
      aria-hidden
      className="mt-3 flex aspect-[4/3] items-end overflow-hidden rounded-xl bg-[radial-gradient(120%_90%_at_80%_10%,color-mix(in_srgb,var(--tint)_35%,var(--background)),var(--surface)_70%)] p-3 transition-colors"
    >
      <span className="flex gap-1.5">
        <span className="h-10 w-7 rounded-full bg-tint/45" />
        <span className="mt-3 h-7 w-6 rounded-full bg-tint/30" />
      </span>
    </div>
  );
}
