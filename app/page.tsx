import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Brand } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Account } from "@/lib/account";

const headerLink =
  "shrink-0 text-sm text-muted-foreground transition-colors hover:text-foreground";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-6">
        <Brand />
        <Suspense
          fallback={
            <Link href="/login" className={headerLink}>
              Sign in
            </Link>
          }
        >
          <AccountLink />
        </Suspense>
      </header>

      <section className="mx-auto w-full max-w-6xl px-6 pt-20 pb-20 md:pt-32 md:pb-28">
        <h1 className="max-w-4xl font-serif text-[clamp(2.75rem,7vw,5.25rem)] leading-[0.98] font-medium text-balance">
          Updates on someone you love, in{" "}
          <span className="text-sage">one place</span>.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-ink-soft">
          When someone is in the hospital, everyone wants to know how
          they&apos;re doing. Post updates once, on a private page, instead of
          answering the same texts all day.
        </p>
        <Link
          href="/new"
          className={cn(
            buttonVariants({ size: "lg" }),
            "mt-10 h-11 rounded-full px-6",
          )}
        >
          Start a page
        </Link>
      </section>

      <section className="flex-1 bg-linear-to-b from-background to-surface to-40%">
        <div className="mx-auto grid w-full max-w-5xl gap-12 px-6 pb-24 md:grid-cols-3 md:gap-10">
          <Point title="One password to share">
            Friends and family read the page with a password you choose. No
            accounts or apps for them to set up.
          </Point>
          <Point title="Post together">
            Invite family to post too. Each update lands on one timeline, newest
            first.
          </Point>
          <Point title="They hear right away">
            Readers can turn on notifications or email updates, so nobody has to
            keep checking.
          </Point>
          <Point title="Kept private">
            Pages are hidden from search engines, photos are stripped of their
            location, and link previews show only the page&apos;s title.
          </Point>
          <Point title="Times that make sense">
            Every update shows in the page&apos;s time zone, so &ldquo;2
            PM&rdquo; means the same thing to everyone.
          </Point>
          <Point title="Like an app">
            On iPhone and Android, readers can add the page to their Home Screen
            and open it like any other app.
          </Point>
        </div>
      </section>

      <footer className="bg-surface">
        <div className="mx-auto flex w-full max-w-5xl gap-6 px-6 pb-10 text-sm text-muted-foreground">
          <Link href="/privacy" className="hover:text-foreground">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-foreground">
            Terms
          </Link>
        </div>
      </footer>
    </main>
  );
}

async function AccountLink() {
  const account = await Account.current();
  return account ? (
    <Link href="/pages" className={headerLink}>
      Your pages
    </Link>
  ) : (
    <Link href="/login" className={headerLink}>
      Sign in
    </Link>
  );
}

function Point({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="font-serif text-2xl font-medium">{title}</h2>
      <p className="mt-3 leading-7 text-ink-soft">{children}</p>
    </div>
  );
}
