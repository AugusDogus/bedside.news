import { ArrowUpRight, HeartHandshake } from "lucide-react";
import type { ReactNode } from "react";
import type { Pin } from "@/db/schema";

// The card pinned above the timeline. The whole card opens the pin's link;
// "Read more" (when the pin has a post) and the poster's edit control sit
// above that click target.
export function PinnedCard({
  pin,
  readMorePostId,
  editor,
}: {
  pin: Pin;
  // The linked post, if it still exists.
  readMorePostId: number | null;
  editor: ReactNode;
}) {
  return (
    <div className="group relative mx-auto mb-12 flex max-w-xl items-center gap-4 rounded-2xl bg-surface px-5 py-4 transition-transform duration-150 ease-out has-[a[data-pin-link]:active]:scale-[0.98]">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <HeartHandshake className="size-5" />
      </span>
      <div className="flex flex-1 flex-col">
        <a
          data-pin-link
          href={pin.url}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-sage-deep"
        >
          {pin.title}
        </a>
        {pin.subtitle && (
          <span className="text-sm text-ink-soft">{pin.subtitle}</span>
        )}
        <div className="relative z-10 flex gap-4 text-sm empty:hidden">
          {readMorePostId !== null && (
            <a
              href={`#post-${readMorePostId}`}
              className="mt-1 text-sage-deep/70 underline decoration-1 underline-offset-[0.2em] transition-colors hover:text-sage-deep"
            >
              Read more
            </a>
          )}
          {editor}
        </div>
      </div>
      <ArrowUpRight className="size-5 shrink-0 text-sage-deep/60 transition-colors group-hover:text-sage-deep" />
    </div>
  );
}
