import { cn } from "@/lib/utils";
import type { PageColor } from "@/lib/page-color";

// A page drawn at phone width, styled like the real timeline (app/[slug]).
// The home page shows a sample one; /new shows the page being set up.

export type PreviewUpdate = {
  time: string;
  title: string;
  body: string;
  photo?: boolean;
};

export function PagePreview({
  title,
  name,
  address,
  color,
  updates,
  className,
}: {
  title: string;
  name: string;
  address: string;
  color: PageColor;
  updates: readonly PreviewUpdate[];
  className?: string;
}) {
  return (
    <div
      data-page-color={color}
      className={cn(
        "overflow-hidden rounded-[2rem] border border-border bg-background shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)]",
        className,
      )}
    >
      <div className="flex h-12 items-center justify-between gap-3 border-b border-border px-5">
        <span className="min-w-0 truncate font-serif text-[0.95rem] font-medium">
          {title}
        </span>
        <span className="max-w-[55%] shrink-0 truncate text-xs text-muted-foreground">
          {address}
        </span>
      </div>

      <div className="px-5 pt-6 pb-2">
        <p className="font-serif text-[2rem] leading-[1.02] font-medium text-balance break-words">
          How <span className="text-tint transition-colors">{name}</span> is
          doing.
        </p>
        <p className="mt-3 text-[0.8rem] text-tint-deep/80 underline decoration-1 underline-offset-[0.2em]">
          Get notified about new updates
        </p>
      </div>

      {updates.length === 0 ? (
        <p className="px-5 pt-6 pb-10 font-serif text-lg text-muted-foreground italic">
          No updates yet.
        </p>
      ) : (
        <ol className="relative mt-5 px-5 pb-6">
          <div
            aria-hidden
            className="timeline-spine absolute top-0 bottom-0 left-[25px]"
          />
          {updates.map((update, index) => (
            <li key={index} className="relative pb-7 pl-8 last:pb-1">
              <span
                aria-hidden
                className="absolute top-[0.3rem] left-0 size-2.5 rounded-full bg-tint shadow-[0_0_0_4px_color-mix(in_srgb,var(--tint)_16%,transparent)] transition-colors"
              />
              <p className="text-xs font-semibold text-muted-foreground">
                {update.time}
              </p>
              <p className="mt-1.5 font-serif text-[1.2rem] leading-tight font-medium break-words">
                {update.title}
              </p>
              {update.body && (
                <p className="mt-1.5 line-clamp-6 font-serif text-[0.9rem] leading-[1.55] break-words whitespace-pre-wrap text-ink-soft">
                  {update.body}
                </p>
              )}
              {update.photo && <PhotoPlaceholder />}
            </li>
          ))}
        </ol>
      )}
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
