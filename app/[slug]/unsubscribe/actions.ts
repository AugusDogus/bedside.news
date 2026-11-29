"use server";

import type { EmailLinkState } from "@/components/email-link-button";
import { EmailLink } from "@/lib/email-link";

export async function unsubscribe(
  slug: string,
  _prev: EmailLinkState,
  formData: FormData,
): Promise<EmailLinkState> {
  return EmailLink.fromForm("unsubscribe", slug, formData);
}
