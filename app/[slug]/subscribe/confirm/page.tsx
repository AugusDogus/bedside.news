import type { Metadata } from "next";
import { Suspense } from "react";
import { EmailLinkButton } from "@/components/email-link-button";
import { PageHeader } from "@/components/page-header";
import { PageTheme } from "@/components/page-theme";
import { EmailLink } from "@/lib/email-link";
import { PageRoute } from "@/lib/page-route";
import { confirmSubscription } from "./actions";

export const metadata: Metadata = { title: "Confirm email updates" };

// Opened from the confirmation email. No page password needed: the signed
// link is the proof, and this page shows only the page's title.
export default function ConfirmPage({
  params,
  searchParams,
}: PageProps<"/[slug]/subscribe/confirm">) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        {Promise.all([params, searchParams]).then(([{ slug }, query]) => (
          <Confirm rawSlug={slug} email={query.email} token={query.token} />
        ))}
      </Suspense>
    </main>
  );
}

async function Confirm({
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
          Confirm email updates
        </h1>
        {link === null ? (
          <p role="alert" className="text-ink-soft">
            This link is incomplete. Open it again from the confirmation email,
            making sure it wasn&apos;t cut off.
          </p>
        ) : (
          <>
            <p className="mb-8 text-ink-soft">
              Send an email to {link.email} when {page.title} has a new update?
            </p>
            <EmailLinkButton
              action={confirmSubscription.bind(null, page.slug)}
              email={link.email}
              token={link.token}
              label="Yes, send me updates"
              pendingLabel="Confirming…"
              doneMessage={`You're subscribed. We'll email ${link.email} when there's a new update. Every email has a link to stop them.`}
            />
          </>
        )}
      </div>
    </PageTheme>
  );
}
