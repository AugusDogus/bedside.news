import Link from "next/link";
import { Brand } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Any address with nothing behind it, including a page that doesn't exist or
// was deleted. It says nothing about whether a page ever existed.
export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-6">
        <Brand />
      </header>
      <section className="mx-auto w-full max-w-2xl px-6 pt-20 pb-24">
        <h1 className="font-serif text-4xl font-medium">
          There&apos;s nothing at this address.
        </h1>
        <p className="mt-4 leading-7 text-ink-soft">
          Check the link you were sent for typos, or ask whoever shared it for
          the right one.
        </p>
        <Link
          href="/"
          className={cn(buttonVariants(), "mt-8 h-9 rounded-full px-4")}
        >
          Go to Bedside News
        </Link>
      </section>
    </main>
  );
}
