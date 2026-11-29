import type { Metadata } from "next";
import { Suspense } from "react";
import { EmailLinkButton } from "@/components/email-link-button";
import { PageHeader } from "@/components/page-header";
import { PageTheme } from "@/components/page-theme";
import { EmailLink } from "@/lib/email-link";
import { PageRoute } from "@/lib/page-route";
import { unsubscribe } from "./actions";

export const metadata: Metadata = { title: "Stop email updates" };

// Linked from every update email. No page password needed: the signed link is
// the proof. Mail apps' one-click unsubscribe uses the API route instead.
export default function UnsubscribePage({
  params,
  searchParams,
}: PageProps<"/[slug]/unsubscribe">) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        {Promise.all([params, searchParams]).then(([{ slug }, query]) => (
          <Unsubscribe rawSlug={slug} email={query.email} token={query.token} />
        ))}
      </Suspense>
    </main>
  );
}

async function Unsubscribe({
  rawSlug,
  email,
  token,
}: {
  rawSlug: string;
  email: unknown;
  token: unknown;
}) {
  const page = await PageRoute.page(rawSlug);
  const link = EmailLink.parse(email, token);
  return (
    <PageTheme color={page.color}>
      <PageHeader slug={page.slug} title={page.title} />
      <div className="mx-auto w-full max-w-md px-6 pt-16 pb-24 md:pt-24">
        <h1 className="mb-6 font-serif text-4xl leading-tight font-medium text-balance">
          Stop email updates
        </h1>
        {link === null ? (
          <p role="alert" className="text-ink-soft">
            This link is incomplete. Open it again from an update email, making
            sure it wasn&apos;t cut off.
          </p>
        ) : (
          <>
            <p className="mb-8 text-ink-soft">
              Stop emailing {link.email} about new updates on {page.title}?
            </p>
            <EmailLinkButton
              action={unsubscribe.bind(null, page.slug)}
              email={link.email}
              token={link.token}
              label="Stop emails"
              pendingLabel="Unsubscribing…"
              doneMessage={`Done. ${link.email} won't get any more emails about ${page.title}.`}
            />
          </>
        )}
      </div>
    </PageTheme>
  );
}
