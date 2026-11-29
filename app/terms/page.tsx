import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { SMS_BRAND } from "@/lib/sms-text";
import { SUPPORT_EMAIL } from "@/lib/support";

export const metadata: Metadata = { title: "Terms of Service" };

function SupportLink() {
  return SUPPORT_EMAIL ? (
    <a
      href={`mailto:${SUPPORT_EMAIL}`}
      className="underline underline-offset-2"
    >
      {SUPPORT_EMAIL}
    </a>
  ) : null;
}

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>
        {SMS_BRAND} hosts private, password-protected pages where families share
        updates on someone they love. By using {SMS_BRAND}, whether you start a
        page, post to one, read one or sign up for its notifications, you agree
        to these terms.
      </p>

      <h2>Accounts</h2>
      <ul>
        <li>
          You need an account to start a page or post to one. Readers don&apos;t
          need one.
        </li>
        <li>You must be at least 13 years old to make an account.</li>
        <li>
          Keep your sign-in details to yourself. You&apos;re responsible for
          what happens under your account.
        </li>
      </ul>

      <h2>Pages and what you post</h2>
      <ul>
        <li>
          You keep ownership of the updates and photos you post. You let us
          store them and show them to the people the page is shared with, only
          to run the service.
        </li>
        <li>
          Only post about someone if you have their permission, or the
          permission of whoever can give it for them, such as their family or
          legal representative.
        </li>
        <li>
          Anyone with a page&apos;s password can read it. Its owners decide who
          gets the password and can change it at any time. We can&apos;t control
          what readers do with what they see.
        </li>
        <li>
          Don&apos;t post anything illegal, anything that harasses or threatens
          someone, or anything you don&apos;t have the right to share.
        </li>
      </ul>

      <h2>Not for emergencies</h2>
      <p>
        {SMS_BRAND} is for sharing news. It isn&apos;t medical advice and
        isn&apos;t monitored. Updates and notifications can be delayed or
        missed. In an emergency, call your local emergency number.
      </p>

      <h2>Ending things</h2>
      <p>
        A page&apos;s owner can delete it at any time, which removes its
        updates, photos and subscribers. We may suspend or remove accounts or
        pages that break these terms. You can ask us to delete your account at
        any time
        {SUPPORT_EMAIL ? (
          <>
            {" "}
            by emailing <SupportLink />
          </>
        ) : null}
        .
      </p>

      <h2>No warranty</h2>
      <p>
        {SMS_BRAND} is provided as is, without warranties of any kind. To the
        extent the law allows, we aren&apos;t liable for indirect or
        consequential damages, or for lost data, arising from your use of the
        service.
      </p>

      <h2>Changes</h2>
      <p>
        We may update these terms. When we do, we&apos;ll change the date at the
        top of this page. Using {SMS_BRAND} after a change means you accept the
        new terms.
      </p>

      <h2 id="sms">Text messages</h2>
      <p>
        {SMS_BRAND} sends text messages to people who sign up on a page&apos;s
        text updates form to be told when that page has a new update. Each
        message names the page and includes a link to it.
      </p>
      <ul>
        <li>
          Message frequency varies with how often updates are posted. Message
          and data rates may apply. Carriers are not liable for delayed or
          undelivered messages.
        </li>
        <li>
          Reply STOP to any message to unsubscribe from all {SMS_BRAND} texts.
          You will receive one confirmation text and no further messages.
        </li>
        <li>Reply START to resubscribe.</li>
        <li>
          Reply HELP for help
          {SUPPORT_EMAIL && (
            <>
              , or email <SupportLink />
            </>
          )}
          .
        </li>
        <li>
          We will not share your mobile information with third parties for
          promotional or marketing purposes.
        </li>
      </ul>

      <h2>Privacy and contact</h2>
      <p>
        See our{" "}
        <Link href="/privacy" className="underline underline-offset-2">
          Privacy Policy
        </Link>{" "}
        for what we collect and how we use it.
        {SUPPORT_EMAIL && (
          <>
            {" "}
            Questions about these terms: <SupportLink />.
          </>
        )}
      </p>
    </LegalPage>
  );
}
