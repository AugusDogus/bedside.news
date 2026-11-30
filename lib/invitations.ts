import "server-only";
import { db } from "@/db";
import { INVITATION_EXPIRES_IN_DAYS } from "@/lib/auth";
import { BRAND } from "@/lib/brand";
import { Email } from "@/lib/email";
import { EmailText } from "@/lib/email-text";
import { RateCounter, type RateRule } from "@/lib/rate-counter";

// Emails an invitation Better Auth has already created. The invitation link
// works whether or not this sends, so the inviter can always copy it instead.

// Invitation emails one account can send a day, across all its pages, so an
// account can't be used to email strangers in bulk.
export const INVITATION_EMAIL_LIMIT: RateRule = {
  limit: 20,
  windowMs: 24 * 60 * 60 * 1000,
};

export type InvitationEmailResult =
  | { status: "sent" }
  | { status: "not_configured" }
  | { status: "rate_limited" }
  | { status: "paused" }
  | { status: "failed" };

export type InvitationEmail = {
  invitationId: string;
  to: string;
  link: string;
  inviter: { id: string; name: string };
  pageName: string;
};

async function send(invite: InvitationEmail): Promise<InvitationEmailResult> {
  if (!Email.isEnabled()) return { status: "not_configured" };
  const allowed = await RateCounter.hit(
    db,
    `invite-email:${invite.inviter.id}`,
    INVITATION_EMAIL_LIMIT,
  );
  if (!allowed.ok) {
    console.warn(
      `Invitation ${invite.invitationId} wasn't emailed: account ${invite.inviter.id} reached ${INVITATION_EMAIL_LIMIT.limit} invitation emails today.`,
    );
    return { status: "rate_limited" };
  }
  const inviter = EmailText.userName(invite.inviter.name) || "Someone";
  const pageName = EmailText.line(invite.pageName);
  const sent = await Email.send("invitation", {
    to: invite.to,
    subject: `${inviter} invited you to post updates on ${pageName}'s page`,
    text: `${inviter} invited you to help post updates on ${pageName}'s page on ${BRAND}.\n\nAccept the invitation here:\n${invite.link}\n\nThe link expires in ${INVITATION_EXPIRES_IN_DAYS} days.`,
  });
  if (sent.ok) return { status: "sent" };
  if (sent.reason === "over_budget") return { status: "paused" };
  // The invitation still exists and its link still works.
  console.error(
    `Invitation ${invite.invitationId} email failed: ${sent.detail}`,
  );
  return sent.reason === "not_configured"
    ? { status: "not_configured" }
    : { status: "failed" };
}

export const Invitations = { send } as const;
