"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";

// The button on the confirm and unsubscribe pages that emails link to. Acting
// on a button press, not on opening the link, keeps mail scanners that
// prefetch links from subscribing or unsubscribing anyone.

export type EmailLinkState =
  { status: "idle" } | { status: "done" } | { status: "invalid_link" };

export function EmailLinkButton({
  action,
  email,
  token,
  label,
  pendingLabel,
  doneMessage,
}: {
  action: (prev: EmailLinkState, formData: FormData) => Promise<EmailLinkState>;
  email: string;
  token: string;
  label: string;
  pendingLabel: string;
  doneMessage: string;
}) {
  const initial: EmailLinkState = { status: "idle" };
  const [state, formAction, pending] = useActionState(action, initial);

  if (state.status === "done") {
    return (
      <p role="status" className="text-lg text-ink-soft">
        {doneMessage}
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="token" value={token} />
      {state.status === "invalid_link" && (
        <p role="alert" className="text-sm text-destructive">
          This link isn&apos;t valid. Open the link from the most recent email
          again, making sure it wasn&apos;t cut off.
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        className="h-10 self-start rounded-full px-5"
        disabled={pending}
      >
        {pending ? pendingLabel : label}
      </Button>
    </form>
  );
}
