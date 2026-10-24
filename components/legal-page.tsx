import type { ReactNode } from "react";
import { Wordmark } from "@/components/wordmark";

// Shared layout for the public privacy policy and terms pages. These must stay
// reachable without the site password (carriers review them) and must not
// mention anything about John's health.
export function LegalPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-6">
        <Wordmark />
      </header>
      <article className="mx-auto w-full max-w-2xl px-6 pt-12 pb-24 [&_h2]:mt-10 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:font-medium [&_p]:mt-4 [&_p]:leading-7 [&_p]:text-ink-soft [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_ul]:text-ink-soft">
        <h1 className="font-serif text-4xl font-medium">{title}</h1>
        <p className="text-sm text-muted-foreground">
          Last updated October 24, 2026
        </p>
        {children}
      </article>
    </main>
  );
}
