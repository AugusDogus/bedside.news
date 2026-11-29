import Link from "next/link";
import { Brand } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-6">
        <Brand />
        <Link
          href="/login"
          className="shrink-0 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Sign in
        </Link>
      </header>
      <section className="mx-auto w-full max-w-6xl px-6 pt-20 pb-20 md:pt-32">
        <h1 className="max-w-3xl font-serif text-[clamp(2.75rem,7vw,5.25rem)] leading-[0.98] font-medium text-balance">
          One place for updates on someone you love.
        </h1>
        <Link
          href="/new"
          className={buttonVariants({
            size: "lg",
            className: "mt-10 h-11 rounded-full px-6",
          })}
        >
          Start a page
        </Link>
      </section>
    </main>
  );
}
