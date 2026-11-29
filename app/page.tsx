import { ArrowDown, ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Brand } from "@/components/brand";
import { LandingPreview } from "@/components/landing-preview";
import { buttonVariants } from "@/components/ui/button";
import { Account } from "@/lib/account";
import { SUPPORT_EMAIL } from "@/lib/support";
import { cn } from "@/lib/utils";

const startButton = cn(
  buttonVariants({ size: "lg" }),
  "h-11 rounded-full px-6 text-[0.95rem] active:scale-[0.97]",
);

const quietLink =
  "text-sm text-muted-foreground transition-colors hover:text-foreground";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col overflow-x-clip">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-6">
        <Brand />
        <nav className="flex items-center gap-5">
          <Suspense
            fallback={
              <Link href="/login" className={quietLink}>
                Sign in
              </Link>
            }
          >
            <AccountLink />
          </Suspense>
          <Link
            href="/new"
            className={cn(
              buttonVariants(),
              "h-9 rounded-full px-4 active:scale-[0.97]",
            )}
          >
            Start a page
          </Link>
        </nav>
      </header>

      <section className="mx-auto grid w-full max-w-6xl items-center gap-16 px-6 pt-14 pb-20 md:pt-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10 lg:pb-28">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-sm text-ink-soft">
            <span aria-hidden className="size-1.5 rounded-full bg-tint" />
            Free for everyone. No ads.
          </p>
          <h1 className="mt-6 max-w-2xl font-serif text-[clamp(2.6rem,6.5vw,4.75rem)] leading-[1] font-medium text-balance">
            One place for updates on someone you love.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-ink-soft">
            When someone is in the hospital, everyone wants to know how
            they&apos;re doing. Post updates once on a private page, and the
            people who care hear about it right away.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link href="/new" className={startButton}>
              Start a page
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-1.5 text-[0.95rem] font-medium text-ink-soft transition-colors hover:text-foreground"
            >
              See how it works
              <ArrowDown className="size-4" />
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <Reassurance>Free, with no paid plans</Reassurance>
            <Reassurance>Nothing for family to install</Reassurance>
            <Reassurance>Ready in a minute</Reassurance>
          </ul>
        </div>

        <LandingPreview />
      </section>

      <section
        id="how-it-works"
        className="scroll-mt-8 border-t border-border bg-surface"
      >
        <div className="mx-auto w-full max-w-6xl px-6 py-20 md:py-24">
          <SectionHeading eyebrow="How it works">
            Three steps, and everyone is in the loop.
          </SectionHeading>
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            <Step number={1} title="Start a page">
              Enter their first name and choose a password. The page lives at an
              address like bedside.news/john.
            </Step>
            <Step number={2} title="Share the link and password">
              Send them to family and friends however you like. Readers
              don&apos;t need an account or an app.
            </Step>
            <Step number={3} title="Post updates">
              Write from any phone or computer. Readers get a notification or an
              email as soon as you post.
            </Step>
          </ol>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 py-20 md:py-24">
        <SectionHeading eyebrow="Made for hard weeks">
          Less time answering texts, more time with them.
        </SectionHeading>
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          <Feature title="Private by default">
            Only people with the password can read the page. It&apos;s hidden
            from search engines, photos lose their location before they&apos;re
            saved, and link previews show only the page&apos;s title.
          </Feature>
          <Feature title="Everyone hears at once">
            Readers can turn on notifications on their phone or get an email for
            each update. Every email has a one-click unsubscribe.
          </Feature>
        </div>
        <ul className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          <Detail title="Post together">
            Invite family to post too. Every update lands on one timeline.
          </Detail>
          <Detail title="Times that make sense">
            Updates show in the page&apos;s time zone, so 2 PM means the same
            thing to everyone.
          </Detail>
          <Detail title="Works like an app">
            Readers can add the page to their Home Screen on iPhone and Android.
          </Detail>
          <Detail title="Its own color">
            Pick a color for the page. Its buttons and app icon follow.
          </Detail>
        </ul>
      </section>

      <section className="px-6 pb-20 md:pb-24">
        <div className="mx-auto w-full max-w-6xl rounded-[2rem] bg-tint-deep px-6 py-14 text-background md:px-14 md:py-16">
          <div className="grid gap-10 md:grid-cols-[1.2fr_1fr] md:items-end">
            <div>
              <h2 className="font-serif text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.05] font-medium text-balance">
                It&apos;s free. That&apos;s the whole plan.
              </h2>
              <p className="mt-5 max-w-lg text-lg leading-8 opacity-85">
                No ads, no trial and no paid tier. We don&apos;t sell anything
                about you or the person you&apos;re writing about. Start a page
                whenever someone needs one.
              </p>
            </div>
            <div className="flex flex-col items-start gap-4 md:items-end">
              <Link
                href="/new"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-background px-6 text-[0.95rem] font-medium text-foreground transition-transform duration-150 ease-out active:scale-[0.97]"
              >
                Start a page
                <ArrowRight className="size-4" />
              </Link>
              <p className="text-sm opacity-75">
                Takes about a minute. No credit card.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Brand />
            <p className="mt-1 text-sm text-muted-foreground">
              Private pages for updates on someone you love.
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/privacy" className={quietLink}>
              Privacy
            </Link>
            <Link href="/terms" className={quietLink}>
              Terms
            </Link>
            <Link href="/login" className={quietLink}>
              Sign in
            </Link>
            {SUPPORT_EMAIL && (
              <a href={`mailto:${SUPPORT_EMAIL}`} className={quietLink}>
                {SUPPORT_EMAIL}
              </a>
            )}
          </nav>
        </div>
      </footer>
    </main>
  );
}

async function AccountLink() {
  const account = await Account.current();
  return account ? (
    <Link href="/pages" className={quietLink}>
      Your pages
    </Link>
  ) : (
    <Link href="/login" className={quietLink}>
      Sign in
    </Link>
  );
}

function Reassurance({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-center gap-1.5">
      <Check className="size-4 text-tint-deep" strokeWidth={2.5} />
      {children}
    </li>
  );
}

function SectionHeading({
  eyebrow,
  children,
}: {
  eyebrow: string;
  children: ReactNode;
}) {
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-medium text-tint-deep">{eyebrow}</p>
      <h2 className="mt-3 font-serif text-[clamp(2rem,4.5vw,3rem)] leading-[1.08] font-medium text-balance">
        {children}
      </h2>
    </div>
  );
}

function Step({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <li>
      <span className="flex size-9 items-center justify-center rounded-full border border-border bg-background font-serif text-lg font-medium text-tint-deep">
        {number}
      </span>
      <h3 className="mt-5 font-serif text-2xl font-medium">{title}</h3>
      <p className="mt-2 leading-7 text-ink-soft">{children}</p>
    </li>
  );
}

function Feature({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-8 md:p-10">
      <h3 className="font-serif text-[1.75rem] leading-tight font-medium">
        {title}
      </h3>
      <p className="mt-3 text-[1.0625rem] leading-8 text-ink-soft">
        {children}
      </p>
    </div>
  );
}

function Detail({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="border-t border-border pt-5">
      <h3 className="font-medium">{title}</h3>
      <p className="mt-1.5 text-sm leading-6 text-ink-soft">{children}</p>
    </li>
  );
}
