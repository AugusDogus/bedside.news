"use server";

import type { EmailLinkState } from "@/components/email-link-button";
import { EmailLink } from "@/lib/email-link";

export async function confirmSubscription(
  slug: string,
  _prev: EmailLinkState,
  formData: FormData,
): Promise<EmailLinkState> {
  return EmailLink.fromForm("confirm", slug, formData);
}
