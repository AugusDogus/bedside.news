import Link from "next/link";
import { BedMark } from "@/lib/bed-mark";

// The product's mark and name, linking home. Pages for a person use
// <Wordmark> instead.
export function Brand() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2 font-serif text-[1.0625rem] leading-tight font-medium sm:gap-2.5 sm:text-xl"
    >
      <span className="flex size-6 shrink-0 items-center justify-center rounded-[6px] bg-tint-light-deep sm:size-7 sm:rounded-[7px]">
        <BedMark className="size-full" />
      </span>
      Bedside News
    </Link>
  );
}
