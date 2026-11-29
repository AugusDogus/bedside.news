import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { subscribers } from "@/db/schema";
import { Email } from "@/lib/email";
import type { EmailAddress } from "@/lib/email-address";
import { SiteUrl } from "@/lib/site-url";
import { SubscriptionToken } from "@/lib/subscription-token";
import { UpdateEmail, type EmailPage } from "@/lib/update-email";

// Email updates for a page. Double opt-in: subscribing sends a confirmation
// link, and only confirmed addresses get update emails. Every update email
// carries a signed one-click unsubscribe link.

// The page someone subscribes to or is emailed about.
export type EmailedPage = { id: string; slug: string; title: string };

// Don't resend a confirmation to the same address sooner than this, so the
// form can't be used to flood someone's inbox.
const RESEND_AFTER_MS = 10 * 60 * 1000;

export type SubscribeResult =
  | { status: "confirmation_sent" }
  | { status: "already_subscribed" }
  | { status: "failed"; detail: string };

export type LinkResult = { status: "done" } | { status: "invalid_link" };

function emailPage(page: EmailedPage): EmailPage {
  return { title: page.title, link: SiteUrl.absolute(`/${page.slug}`) };
}

function signedQuery(
  purpose: "confirm" | "unsubscribe",
  page: EmailedPage,
  email: string,
): string {
  const token = SubscriptionToken.sign(purpose, { pageId: page.id, email });
  return new URLSearchParams({ email, token }).toString();
}

// Where the email's confirm button goes.
function confirmLink(page: EmailedPage, email: string): string {
  return SiteUrl.absolute(
    `/${page.slug}/subscribe/confirm?${signedQuery("confirm", page, email)}`,
  );
}

// The unsubscribe page linked in the email body (asks before unsubscribing,
// so link scanners can't unsubscribe anyone).
function unsubscribePageLink(page: EmailedPage, email: string): string {
  return SiteUrl.absolute(
    `/${page.slug}/unsubscribe?${signedQuery("unsubscribe", page, email)}`,
  );
}

// The RFC 8058 one-click endpoint mail apps POST to.
function oneClickLink(page: EmailedPage, email: string): string {
  return SiteUrl.absolute(
    `/api/pages/${page.slug}/unsubscribe?${signedQuery("unsubscribe", page, email)}`,
  );
}

const row = (pageId: string, email: string) =>
  and(eq(subscribers.pageId, pageId), eq(subscribers.email, email));

async function subscribe(
  page: EmailedPage,
  email: EmailAddress,
): Promise<SubscribeResult> {
  const [existing] = await db
    .select()
    .from(subscribers)
    .where(row(page.id, email));
  if (existing?.status === "confirmed") return { status: "already_subscribed" };

  const now = new Date();
  if (
    existing &&
    now.getTime() - existing.requestedAt.getTime() < RESEND_AFTER_MS
  ) {
    return { status: "confirmation_sent" };
  }

  await db
    .insert(subscribers)
    .values({ email, pageId: page.id, status: "pending", requestedAt: now })
    .onConflictDoUpdate({
      target: [subscribers.email, subscribers.pageId],
      set: { requestedAt: now },
    });

  const content = UpdateEmail.confirmation(
    emailPage(page),
    confirmLink(page, email),
  );
  const sent = await Email.send({ to: email, ...content });
  if (!sent.ok) return { status: "failed", detail: sent.detail };
  return { status: "confirmation_sent" };
}

async function confirm(
  page: EmailedPage,
  email: EmailAddress,
  token: string,
): Promise<LinkResult> {
  if (!SubscriptionToken.verify("confirm", { pageId: page.id, email }, token))
    return { status: "invalid_link" };
  const now = new Date();
  await db
    .insert(subscribers)
    .values({
      email,
      pageId: page.id,
      status: "confirmed",
      requestedAt: now,
      confirmedAt: now,
    })
    .onConflictDoUpdate({
      target: [subscribers.email, subscribers.pageId],
      set: { status: "confirmed", confirmedAt: now },
    });
  return { status: "done" };
}

// Deleting is idempotent, so a second click or a mail app's retry is fine.
async function unsubscribe(
  page: EmailedPage,
  email: EmailAddress,
  token: string,
): Promise<LinkResult> {
  if (
    !SubscriptionToken.verify("unsubscribe", { pageId: page.id, email }, token)
  )
    return { status: "invalid_link" };
  await db.delete(subscribers).where(row(page.id, email));
  return { status: "done" };
}

// Emails every confirmed subscriber about a new post. Failures are logged,
// never thrown: the post is already published.
async function notifyNewUpdate(
  page: EmailedPage,
  title: string,
): Promise<void> {
  const confirmed = await db
    .select({ email: subscribers.email })
    .from(subscribers)
    .where(
      and(eq(subscribers.pageId, page.id), eq(subscribers.status, "confirmed")),
    );
  if (confirmed.length === 0) return;

  const messages = confirmed.map(({ email }) => ({
    to: email,
    ...UpdateEmail.newUpdate(
      emailPage(page),
      title,
      unsubscribePageLink(page, email),
    ),
    unsubscribeUrl: oneClickLink(page, email),
  }));
  const { sent, failures } = await Email.sendMany(messages);
  for (const failure of failures) {
    console.error(`Email notifyNewUpdate(${page.slug}): ${failure}`);
  }
  console.info(
    `Email notifyNewUpdate(${page.slug}): sent ${sent} of ${messages.length} emails`,
  );
}

export const Subscribers = {
  subscribe,
  confirm,
  unsubscribe,
  notifyNewUpdate,
} as const;
