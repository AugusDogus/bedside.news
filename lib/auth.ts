import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { magicLink, organization } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { Email } from "@/lib/email";
import { EmailText } from "@/lib/email-text";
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

export const INVITATION_EXPIRES_IN_DAYS = 14;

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
  // Page names and addresses only change through the app (lib/pages.ts
  // updateSettings, which checks them and never changes the address), so
  // nobody can rename a page or take over another address through Better
  // Auth's own endpoint.
  disabledPaths: ["/organization/update"],
  // Names show in invitation emails and settings, so they're kept to one
  // short line however they arrive (sign-up form, Google, API).
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: { ...user, name: EmailText.userName(user.name) },
        }),
      },
      update: {
        before: async (user) =>
          typeof user.name === "string"
            ? { data: { ...user, name: EmailText.userName(user.name) } }
            : undefined,
      },
    },
  },
  plugins: [
    // One organization per page. Pages are created through lib/pages.ts,
    // which also saves the page's settings.
    organization({
      creatorRole: "owner",
      // Only the server makes pages (Pages.create, with no session, which
      // Better Auth treats as a system action), so people can't claim
      // addresses through /organization/create.
      allowUserToCreateOrganization: false,
      // With email on, accepting needs a verified address (an emailed
      // sign-in link verifies it), so a stranger who signs up with the
      // invited address first can't take the invitation. Without email
      // there's no way to verify, and the invitation link itself is the
      // secret (README.md).
      requireEmailVerificationOnInvitation: Email.isEnabled(),
      invitationExpiresIn: INVITATION_EXPIRES_IN_DAYS * 24 * 60 * 60,
      // No sendInvitationEmail: the settings page emails invitations itself
      // (lib/invitations.ts), so it can rate-limit them and tell the inviter
      // when one wasn't emailed.
    }),
    magicLink({
      expiresIn: 15 * 60,
      async sendMagicLink({ email, url }) {
        const sent = await Email.send("sign_in", {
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
