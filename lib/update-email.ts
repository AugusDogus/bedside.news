import { BRAND } from "@/lib/brand";

// Wording of the emails subscribers get. They name the page but never include
// an update's text: the page stays behind its password.

// The page an email is about. `link` is its absolute address.
export type EmailPage = { title: string; link: string };

export type EmailContent = { subject: string; text: string };

function confirmation(page: EmailPage, confirmLink: string): EmailContent {
  return {
    subject: `Confirm email updates for ${page.title}`,
    text: `Someone asked to get an email from ${BRAND} when ${page.title} has a new update.\n\nTo start getting them, confirm here:\n${confirmLink}\n\nIf you didn't ask for this, ignore this email and you won't hear from us again.`,
  };
}

function newUpdate(
  page: EmailPage,
  title: string,
  unsubscribeLink: string,
): EmailContent {
  const trimmed = title.trim();
  return {
    subject: `New update on ${page.title}: ${trimmed}`,
    text: `There's a new update on ${page.title}: ${trimmed}\n\nRead it here (you'll need the page's password if this device hasn't entered it):\n${page.link}\n\nYou're getting this because you asked for email updates from ${BRAND}. Stop them here:\n${unsubscribeLink}`,
  };
}

export const UpdateEmail = { confirmation, newUpdate } as const;
