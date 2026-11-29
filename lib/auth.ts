import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { magicLink, organization } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { Email } from "@/lib/email";
import { SiteUrl } from "@/lib/site-url";

// Accounts for the people who run and post to pages. People who only read a
// page never sign up; they use that page's shared password (lib/access.ts).
//
// Sign-in methods beyond email and password turn on when their keys are set.
const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      }
    : null;

export const signInMethods = {
  google: google !== null,
  // Sign-in links need email, which is optional (lib/email.ts).
  emailLink: Email.isEnabled(),
} as const;
export type SignInMethods = typeof signInMethods;

// Reads BETTER_AUTH_SECRET from the environment. The address comes from
// SiteUrl, so preview deployments work without BETTER_AUTH_URL.
export const auth = betterAuth({
  appName: "Bedside News",
  baseURL: SiteUrl.origin(),
  trustedOrigins: SiteUrl.deploymentOrigins(),
  database: drizzleAdapter(db, { provider: "sqlite", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 10 },
  socialProviders: google ? { google } : {},
  rateLimit: { enabled: true, storage: "database" },
  plugins: [
    // One organization per page. Pages are created through lib/pages.ts,
    // which also saves the page's settings.
    organization({
      creatorRole: "owner",
      invitationExpiresIn: 14 * 24 * 60 * 60,
      // Emailed when email is set up. Either way the inviter can copy the
      // link from the page's settings and send it themselves.
      async sendInvitationEmail({ id, email, organization, inviter }) {
        if (!Email.isEnabled()) return;
        const sent = await Email.send({
          to: email,
          subject: `${inviter.user.name} invited you to post updates on ${organization.name}'s page`,
          text: `${inviter.user.name} invited you to help post updates on ${organization.name}'s page on Bedside News.\n\nAccept the invitation here:\n${SiteUrl.absolute(`/invite/${id}`)}\n\nThe link expires in 14 days.`,
        });
        if (!sent.ok) {
          // The invitation still exists and its link still works.
          console.error(`Invitation ${id} email failed: ${sent.detail}`);
        }
      },
    }),
    magicLink({
      expiresIn: 15 * 60,
      async sendMagicLink({ email, url }) {
        const sent = await Email.send({
          to: email,
          subject: "Your Bedside News sign-in link",
          text: `Use this link to sign in to Bedside News:\n\n${url}\n\nIt works once and expires in 15 minutes. If you didn't ask for it, you can ignore this email.`,
        });
        // Better Auth reports a thrown error to the person as a failed request.
        if (!sent.ok)
          throw new Error(`Sign-in link email failed: ${sent.detail}`);
      },
    }),
    // Must stay last: lets server actions that call auth.api set cookies.
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
