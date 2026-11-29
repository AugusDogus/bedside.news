import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/wordmark";

// Header for a page's own screens: its title, linking back to the timeline.
export function PageHeader({
  slug,
  title,
  children,
}: {
  slug: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-6">
      <Link href={`/${slug}`}>
        <Wordmark title={title} />
      </Link>
      {children}
    </header>
  );
}
