import { PAGE_BACKGROUND } from "@/lib/page-color";

// The Bedside News mark: a bed seen from the side with a heart over it, on a
// 48-unit grid. This is the glyph alone; callers put it on a tile in the
// page's color. The pillow is the paper color at partial opacity, so it takes
// a light shade of whatever tile it sits on.

const HEART = "#f4c46a";

export function BedMark({
  size,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const paper = PAGE_BACKGROUND.light;
  return (
    <svg
      width={size}
      height={size}
      className={className}
      viewBox="0 0 48 48"
      aria-hidden
    >
      <path
        fill={HEART}
        d="M31 21c-4.6-2.9-7-5.5-7-8.4a3.6 3.6 0 0 1 7-1.4a3.6 3.6 0 0 1 7 1.4c0 2.9-2.4 5.5-7 8.4z"
      />
      <rect fill={paper} x="6" y="18" width="4.5" height="22" rx="1.6" />
      <rect
        fill={paper}
        fillOpacity={0.6}
        x="12"
        y="24.5"
        width="9"
        height="4.5"
        rx="2.25"
      />
      <rect fill={paper} x="6" y="29" width="36" height="6.5" rx="1.6" />
      <rect fill={paper} x="37.5" y="33" width="4.5" height="7" rx="1.6" />
    </svg>
  );
}
