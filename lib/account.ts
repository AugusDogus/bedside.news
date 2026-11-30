import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ReturnPath } from "@/lib/return-path";

// The signed-in account, from the Better Auth session cookie.
// emailVerified: they proved they own the address, e.g. with an emailed
// sign-in link or Google.
export type Account = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
};

// Reads the request, so callers must sit behind a <Suspense> boundary.
async function current(): Promise<Account | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email, emailVerified } = session.user;
  return { id, name, email, emailVerified };
}

// The signed-in account, or a redirect to sign in and come back to `returnTo`.
async function require(returnTo: string): Promise<Account> {
  const account = await current();
  if (!account) redirect(ReturnPath.signInHref("/login", returnTo));
  return account;
}

export const Account = { current, require } as const;
