import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { BRAND } from "@/lib/brand";
import { SUPPORT_EMAIL } from "@/lib/support";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        {BRAND} hosts unlisted pages, password-protected if their owners choose,
        where families share
        updates on someone they love. This policy explains what we collect and
        how we use it.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Accounts.</strong> People who start a page or post to one
          create an account with their name and email, and either a password
          (stored only as a secure hash) or Google sign-in. While signed in, we
          keep the device&apos;s IP address and browser type with the session.
        </li>
        <li>
          <strong>Pages.</strong> The page&apos;s name, title, reader password
          and time zone, plus the updates and photos posted to it. Photos are
          re-encoded when uploaded, which removes their location and camera
          details.
        </li>
        <li>
          <strong>Readers.</strong> People who only read a page don&apos;t make
          an account. We set a cookie on their device that remembers they
          entered the page&apos;s password.
        </li>
        <li>
          <strong>Notifications.</strong> If you turn on notifications, we keep
          the address your browser&apos;s push service gives us for your device,
          and which pages you want notifications from.
        </li>
        <li>
          <strong>Email updates.</strong> If you sign up for email updates, we
          keep your email address, which pages you signed up for, and when you
          confirmed.
        </li>
        <li>
          <strong>Usage.</strong> We count page views and a few actions, like
          signing in or posting, with Vercel Web Analytics, which doesn&apos;t
          use cookies.
        </li>
      </ul>

      <h2>How we use it</h2>
      <p>
        Only to run the pages: to show updates to the people a page is shared
        with, to let its members post, and to send the notifications and emails
        people sign up for.
      </p>

      <h2>Sharing</h2>
      <p>
        We do not sell, rent, or share your personal information with anyone for
        their own use, and we never use your email address for marketing.
      </p>
      <p>
        We rely on these providers to run the service, and they handle data only
        for that purpose: Vercel (hosting and analytics), Turso (database),
        Nightmail (delivering email), Google (if you sign in with Google), and
        your browser&apos;s push service (delivering notifications, which
        include the page&apos;s title and the update&apos;s title).
      </p>

      <h2>Opting out</h2>
      <p>
        Every update email has a link to stop them, which deletes your address
        from that page right away. Turn off notifications from a page&apos;s
        notification settings, or in your device&apos;s settings.
      </p>

      <h2>Retention and deletion</h2>
      <p>
        We keep a page&apos;s updates, photos and subscribers until its owner
        deletes the page, which removes them all. We keep an email address until
        you unsubscribe or the page is deleted.{" "}
        {SUPPORT_EMAIL ? (
          <>
            To have your account or anything else deleted, email{" "}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="underline underline-offset-2"
            >
              {SUPPORT_EMAIL}
            </a>
            .
          </>
        ) : null}
      </p>

      <p>
        See also the{" "}
        <Link href="/terms" className="underline underline-offset-2">
          Terms of Service
        </Link>
        .
      </p>
    </LegalPage>
  );
}
