import { BRAND } from "@/lib/brand";
import { EmailText } from "@/lib/email-text";

// Wording of the emails subscribers get. They name the page but never include
// an update's text: the page stays behind its password. Typed text is passed
// through EmailText.line so it can't add lines to a subject or the body.

// The page an email is about. `link` is its absolute address.
export type EmailPage = { title: string; link: string };

export type EmailContent = { subject: string; text: string };

// The subject leaves out the page title: anyone can type any address into
// the form, so the subject shouldn't carry text they chose.
function confirmation(page: EmailPage, confirmLink: string): EmailContent {
  const pageTitle = EmailText.line(page.title);
  return {
    subject: `Confirm your ${BRAND} email updates`,
    text: `Someone asked to get an email from ${BRAND} when ${pageTitle} has a new update.\n\nTo start getting them, confirm here:\n${confirmLink}\n\nIf you didn't ask for this, ignore this email and you won't hear from us again.`,
  };
}

function newUpdate(
  page: EmailPage,
  title: string,
  unsubscribeLink: string,
): EmailContent {
  const pageTitle = EmailText.line(page.title);
  const trimmed = EmailText.line(title);
  return {
    subject: `New update on ${pageTitle}: ${trimmed}`,
    text: `There's a new update on ${pageTitle}: ${trimmed}\n\nRead it here (you'll need the page's password if this device hasn't entered it):\n${page.link}\n\nYou're getting this because you asked for email updates from ${BRAND}. Stop them here:\n${unsubscribeLink}`,
  };
}

export const UpdateEmail = { confirmation, newUpdate } as const;
