import "server-only";
import type { EmailLinkState } from "@/components/email-link-button";
import { EmailAddress } from "@/lib/email-address";
import { Pages } from "@/lib/pages";
import { Subscribers, type LinkResult } from "@/lib/subscribers";

// Shared handling for the signed confirm and unsubscribe links in emails.
// They work without an account or the page password: the token proves the
// link came from us, for that address and page.

export type EmailLinkKind = "confirm" | "unsubscribe";

// The address and token from a link's query or a form, or null if either is
// missing or the address is malformed.
function parse(
  email: unknown,
  token: unknown,
): { email: EmailAddress; token: string } | null {
  if (typeof email !== "string" || typeof token !== "string" || !token)
    return null;
  const parsed = EmailAddress.parse(email);
  return parsed === null ? null : { email: parsed, token };
}

async function apply(
  kind: EmailLinkKind,
  slug: string,
  rawEmail: unknown,
  rawToken: unknown,
): Promise<LinkResult> {
  const page = await Pages.find(slug);
  const link = parse(rawEmail, rawToken);
  if (page === null || link === null) return { status: "invalid_link" };
  return kind === "confirm"
    ? Subscribers.confirm(page, link.email, link.token)
    : Subscribers.unsubscribe(page, link.email, link.token);
}

async function fromForm(
  kind: EmailLinkKind,
  slug: string,
  formData: FormData,
): Promise<EmailLinkState> {
  const result = await apply(
    kind,
    slug,
    formData.get("email"),
    formData.get("token"),
  );
  return result.status === "done" ? { status: "done" } : result;
}

export const EmailLink = { parse, apply, fromForm } as const;
