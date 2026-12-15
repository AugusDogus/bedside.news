import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { CopyButton } from "@/components/copy-button";
import { PageHeader } from "@/components/page-header";
import { PageTheme } from "@/components/page-theme";
import { buttonVariants } from "@/components/ui/button";
import { Access } from "@/lib/access";
import { Account } from "@/lib/account";
import { PageRoute } from "@/lib/page-route";
import { SiteUrl } from "@/lib/site-url";
import { cn } from "@/lib/utils";
import { Viewer } from "@/lib/viewer";
import { ClearDraft } from "./clear-draft";

export const metadata: Metadata = { title: "Your page is live" };

// Where /new lands after publishing: the two things to send people.
export default function WelcomePage({
  params,
  searchParams,
}: PageProps<"/[slug]/welcome">) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        {Promise.all([params, searchParams]).then(([{ slug }, query]) => (
          <Welcome rawSlug={slug} updateUnsaved={query.update === "unsaved"} />
        ))}
      </Suspense>
    </main>
  );
}

async function Welcome({
  rawSlug,
  updateUnsaved,
}: {
  rawSlug: string;
  updateUnsaved: boolean;
}) {
  const page = await PageRoute.page(rawSlug);
  await Account.require(`/${page.slug}/welcome`);
  const viewer = await Viewer.of(page);
  if (!(viewer.kind === "member" && Viewer.canManage(viewer))) {
    redirect(`/${page.slug}`);
  }

  const link = SiteUrl.absolute(`/${page.slug}`);
  const open = Access.isOpen(page);
  const both = `${page.title}\n${link}\nPassword: ${page.viewerPassword}`;

  return (
    <PageTheme color={page.color}>
      <ClearDraft />
      <PageHeader slug={page.slug} title={page.title} />
      <div className="mx-auto w-full max-w-xl px-6 pt-14 pb-24 md:pt-24">
        <h1 className="font-serif text-4xl leading-tight font-medium text-balance md:text-5xl">
          {page.name}&apos;s page is live.
        </h1>
        <p className="mt-4 text-lg text-ink-soft">
          {open
            ? "Send family and friends the link. Anyone with it can read the page and turn on notifications there."
            : "Send family and friends the link and the password. They'll type the password once on each device, and can turn on notifications from the page."}
        </p>

        {updateUnsaved && (
          <p role="alert" className="mt-6 text-destructive">
            The page was published, but its first update didn&apos;t save. Post
            it from the page with New update.
          </p>
        )}

        <dl className="mt-10 divide-y divide-border border-y border-border">
          <ShareRow term="Link" detail={SiteUrl.display(`/${page.slug}`)}>
            <CopyButton text={link} label="Copy" />
          </ShareRow>
          {!open && (
            <ShareRow term="Password" detail={page.viewerPassword}>
              <CopyButton text={page.viewerPassword} label="Copy" />
            </ShareRow>
          )}
        </dl>
        {!open && (
          <div className="mt-4">
            <CopyButton text={both} label="Copy both, ready to send" />
          </div>
        )}

        <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link
            href={`/${page.slug}`}
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-11 rounded-full px-6",
            )}
          >
            Go to the page
          </Link>
          <Link
            href={`/${page.slug}/settings`}
            className="text-sm text-ink-soft underline decoration-1 underline-offset-[0.2em] hover:text-foreground"
          >
            Invite someone to help post
          </Link>
        </div>
      </div>
    </PageTheme>
  );
}

function ShareRow({
  term,
  detail,
  children,
}: {
  term: string;
  detail: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 py-3.5">
      <dt className="w-24 shrink-0 text-sm text-muted-foreground">{term}</dt>
      <dd className="min-w-0 flex-1 truncate text-lg">{detail}</dd>
      {children}
    </div>
  );
}
