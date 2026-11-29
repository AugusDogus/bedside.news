import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { SignOutButton } from "@/components/sign-out-button";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Account } from "@/lib/account";
import { Pages, type PageRole } from "@/lib/pages";

export const metadata: Metadata = { title: "Your pages" };

const ROLE_LABELS: Record<PageRole, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Can post",
};

export default function PagesPage() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-6">
        <Brand />
        <SignOutButton />
      </header>
      <div className="mx-auto w-full max-w-3xl px-6 pt-12 pb-24 md:pt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-serif text-4xl leading-tight font-medium md:text-5xl">
            Your pages
          </h1>
          <Link
            href="/new"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-10 rounded-full px-5",
            )}
          >
            Start a page
          </Link>
        </div>
        <Suspense fallback={null}>
          <PageList />
        </Suspense>
      </div>
    </main>
  );
}

async function PageList() {
  const account = await Account.require("/pages");
  const pages = await Pages.listForUser(account.id);
  if (pages.length === 0) {
    return (
      <p className="mt-8 text-lg text-ink-soft">
        You&apos;re not on any pages yet. Start one, or ask whoever runs a page
        to invite you.
      </p>
    );
  }
  return (
    <ul className="mt-8 divide-y divide-border border-y border-border">
      {pages.map((page) => (
        <li key={page.id}>
          <Link
            href={`/${page.slug}`}
            className="flex items-baseline justify-between gap-4 py-4 transition-colors hover:text-tint-deep"
          >
            <span className="flex items-baseline gap-3">
              <span
                aria-hidden
                data-page-color={page.color}
                className="size-2.5 shrink-0 self-center rounded-full bg-tint"
              />
              <span className="font-serif text-xl font-medium">
                {page.title}
              </span>
            </span>
            <span className="shrink-0 text-sm text-muted-foreground">
              bedside.news/{page.slug} · {ROLE_LABELS[page.role]}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
