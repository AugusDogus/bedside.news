import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { magicLink, organization } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { Email } from "@/lib/email";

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

// Reads BETTER_AUTH_SECRET and BETTER_AUTH_URL from the environment.
export const auth = betterAuth({
  appName: "Bedside News",
  database: drizzleAdapter(db, { provider: "sqlite", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 10 },
  socialProviders: google ? { google } : {},
  rateLimit: { enabled: true, storage: "database" },
  // Must stay last: lets server actions that call auth.api set cookies.
  plugins: [
    // One organization per page. Pages are created through lib/pages.ts,
    // which also saves the page's settings.
    organization({ creatorRole: "owner" }),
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
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
