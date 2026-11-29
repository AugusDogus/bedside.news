import type { ReactNode } from "react";
import { Brand } from "@/components/brand";

// Layout for sign-in, sign-up and other short account forms.
export function AuthShell({
  title,
  children,
}: {
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-6">
        <Brand />
      </header>
      <div className="flex flex-1 items-center justify-center px-6 pb-16">
        <div className="w-full max-w-sm">
          <h1 className="mb-8 font-serif text-4xl leading-tight font-medium text-balance">
            {title}
          </h1>
          {children}
        </div>
      </div>
    </main>
  );
}
