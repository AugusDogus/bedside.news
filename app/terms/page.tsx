import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { BRAND } from "@/lib/brand";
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
        {BRAND} hosts unlisted pages, password-protected if their owners choose,
        where families share
        updates on someone they love. By using {BRAND}, whether you start a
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
          Anyone with a page&apos;s password can read it, or anyone with its
          link if it has no password. Its owners decide who gets the password
          and can add, change or remove it at any time. We can&apos;t control
          what readers do with what they see.
        </li>
        <li>
          Don&apos;t post anything illegal, anything that harasses or threatens
          someone, or anything you don&apos;t have the right to share.
        </li>
      </ul>

      <h2>Not for emergencies</h2>
      <p>
        {BRAND} is for sharing news. It isn&apos;t medical advice and isn&apos;t
        monitored. Updates and notifications can be delayed or missed. In an
        emergency, call your local emergency number.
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
        {BRAND} is provided as is, without warranties of any kind. To the extent
        the law allows, we aren&apos;t liable for indirect or consequential
        damages, or for lost data, arising from your use of the service.
      </p>

      <h2>Changes</h2>
      <p>
        We may update these terms. When we do, we&apos;ll change the date at the
        top of this page. Using {BRAND} after a change means you accept the new
        terms.
      </p>

      <h2 id="email-updates">Email updates</h2>
      <ul>
        <li>
          Readers can ask for an email when a page has a new update. We send one
          email to confirm the address, and nothing more until it&apos;s
          confirmed.
        </li>
        <li>
          Update emails name the page and the update&apos;s title, with a link
          to the page. They never include the update itself.
        </li>
        <li>
          Every update email has a link to stop them, which works right away.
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
