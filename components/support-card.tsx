import { ArrowUpRight, HeartHandshake } from "lucide-react";

const FUNDRAISER_URL =
  "https://example.com/fundraiser";

// Pinned above the timeline: a fundraiser the family shared.
export function SupportCard() {
  return (
    <a
      href={FUNDRAISER_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="group mx-auto mb-12 flex max-w-xl items-center gap-4 rounded-2xl bg-surface px-5 py-4 transition-transform duration-150 ease-out active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage-deep"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <HeartHandshake className="size-5" />
      </span>
      <span className="flex flex-1 flex-col">
        <span className="font-medium">Support the family</span>
        <span className="text-sm text-ink-soft">
          A way to help the family while John recovers
        </span>
      </span>
      <ArrowUpRight className="size-5 shrink-0 text-sage-deep/60 transition-colors group-hover:text-sage-deep" />
    </a>
  );
}
