import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { SMS_BRAND } from "@/lib/sms-text";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        {SMS_BRAND} is a private, password-protected website run by an
        individual to share updates with friends and family. This policy
        explains what we collect for text message notifications and how we use
        it.
      </p>

      <h2>What we collect</h2>
      <p>
        If you sign up for text notifications, we collect your mobile phone
        number, the date you gave consent, and whether you have opted out. We do
        not collect anything else through the sign-up form.
      </p>

      <h2>How we use it</h2>
      <p>
        We use your phone number only to send you a confirmation text and then a
        short text when a new update is posted on the website. Message frequency
        varies. Message and data rates may apply.
      </p>

      <h2>Sharing</h2>
      <p>
        We do not sell, rent, or share your phone number or other personal
        information with anyone. No mobile information will be shared with third
        parties or affiliates for marketing or promotional purposes. Text
        messaging originator opt-in data and consent will not be shared with any
        third parties. Phone numbers are passed only to our messaging provider,
        Telnyx, for the sole purpose of delivering the texts you signed up for.
      </p>

      <h2>Opting out</h2>
      <p>
        Reply STOP to any text to stop receiving messages. You will get one
        final text confirming you have been unsubscribed. Reply START to
        resubscribe. Reply HELP for help.
      </p>

      <h2>Retention and deletion</h2>
      <p>
        We keep your phone number, and a record of your consent or opt-out, for
        as long as the site is running. Opting out with STOP stops all messages.
        To have your number deleted entirely, reply HELP for our contact details
        and ask us to remove it.
      </p>
    </LegalPage>
  );
}
