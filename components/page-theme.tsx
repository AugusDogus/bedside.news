import type { ReactNode } from "react";
import type { PageColor } from "@/lib/page-color";

// Gives a page's screens its chosen color: app/globals.css sets the accent
// variables under [data-page-color]. `contents` keeps the layout unchanged.
export function PageTheme({
  color,
  children,
}: {
  color: PageColor;
  children: ReactNode;
}) {
  return (
    <div data-page-color={color} className="contents">
      {children}
    </div>
  );
}
