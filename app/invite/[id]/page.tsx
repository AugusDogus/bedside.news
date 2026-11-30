import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AuthShell } from "@/components/auth-shell";
import { SignOutButton } from "@/components/sign-out-button";
import { Account } from "@/lib/account";
import { Email } from "@/lib/email";
import { Members, type InvitationDetails } from "@/lib/members";
import { ReturnPath } from "@/lib/return-path";
import { AcceptButton } from "./accept-button";
import { VerifyEmailButton } from "./verify-email-button";

export const metadata: Metadata = { title: "Invitation" };

export default function InvitePage({ params }: PageProps<"/invite/[id]">) {
  return (
    <AuthShell title="You're invited">
      <Suspense fallback={null}>
        {params.then(({ id }) => (
          <Invitation id={id} />
        ))}
      </Suspense>
    </AuthShell>
  );
}

const NOT_PENDING: Record<
  Exclude<InvitationDetails["status"], "pending">,
  string
> = {
  accepted: "This invitation has already been accepted.",
  rejected: "This invitation was declined.",
  canceled: "This invitation was canceled. Ask whoever sent it for a new one.",
  expired: "This invitation has expired. Ask whoever sent it for a new one.",
};

async function Invitation({ id }: { id: string }) {
  const details = await Members.invitationDetails(id);
  if (details === null) {
    return (
      <Lead>
        This invitation link isn&apos;t valid. Check that you copied all of it,
        or ask for a new one.
      </Lead>
    );
  }
  if (details.status !== "pending") {
    return (
      <div className="flex flex-col gap-4">
        <Lead>{NOT_PENDING[details.status]}</Lead>
        <Link
          href={`/${details.page.slug}`}
          className="text-sm underline underline-offset-2"
        >
          Go to {details.page.title}
        </Link>
      </div>
    );
  }

  const intro = (
    <Lead>
      {details.inviterName} invited you to help post updates on{" "}
      <strong className="font-medium text-foreground">
        {details.page.title}
      </strong>
      .
    </Lead>
  );
  const account = await Account.current();
  const here = `/invite/${id}`;

  if (account === null) {
    return (
      <div className="flex flex-col gap-6">
        {intro}
        <Lead>
          Sign in or create an account with{" "}
          <strong className="font-medium text-foreground">
            {details.email}
          </strong>{" "}
          to accept.
        </Lead>
        <div className="flex gap-4 text-sm">
          <Link
            href={ReturnPath.signInHref("/signup", here)}
            className="underline underline-offset-2"
          >
            Create an account
          </Link>
          <Link
            href={ReturnPath.signInHref("/login", here)}
            className="underline underline-offset-2"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  if (account.email.toLowerCase() !== details.email.toLowerCase()) {
    return (
      <div className="flex flex-col gap-6">
        {intro}
        <Lead>
          This invitation is for {details.email}, but you&apos;re signed in as{" "}
          {account.email}. Sign out, then sign in with {details.email}.
        </Lead>
        <SignOutButton redirectTo={ReturnPath.signInHref("/login", here)} />
      </div>
    );
  }

  // Matches auth.ts: with email on, Better Auth only accepts from a
  // verified address.
  if (Email.isEnabled() && !account.emailVerified) {
    return (
      <div className="flex flex-col gap-6">
        {intro}
        <Lead>
          First, confirm that {details.email} is yours. We&apos;ll email it a
          sign-in link that brings you back here to accept.
        </Lead>
        <VerifyEmailButton email={details.email} returnTo={here} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {intro}
      <AcceptButton invitationId={id} />
    </div>
  );
}

function Lead({ children }: { children: ReactNode }) {
  return <p className="text-lg text-ink-soft">{children}</p>;
}
