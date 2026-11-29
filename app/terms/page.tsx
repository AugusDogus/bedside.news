import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { SMS_BRAND } from "@/lib/sms-text";
import { SUPPORT_EMAIL } from "@/lib/support";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <LegalPage title="SMS Terms">
      <h2>Program</h2>
      <p>
        {SMS_BRAND} sends text messages to people who sign up on a page&apos;s
        text updates form to be told when that page has a new update. Each
        message names the page and includes a link to it.
      </p>

      <h2>Frequency and cost</h2>
      <p>
        Message frequency varies with how often updates are posted. Message and
        data rates may apply. Carriers are not liable for delayed or undelivered
        messages.
      </p>

      <h2>Opting out and help</h2>
      <ul>
        <li>
          Reply STOP to any message to unsubscribe from all {SMS_BRAND} texts.
          You will receive one confirmation text and no further messages.
        </li>
        <li>Reply START to resubscribe.</li>
        <li>
          Reply HELP for help
          {SUPPORT_EMAIL && (
            <>
              , or email{" "}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="underline underline-offset-2"
              >
                {SUPPORT_EMAIL}
              </a>
            </>
          )}
          .
        </li>
      </ul>

      <h2>Privacy</h2>
      <p>
        See our{" "}
        <Link href="/privacy" className="underline underline-offset-2">
          Privacy Policy
        </Link>
        . We will not share your mobile information with third parties for
        promotional or marketing purposes.
      </p>
    </LegalPage>
  );
}
