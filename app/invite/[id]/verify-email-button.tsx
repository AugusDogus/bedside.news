"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

type Status =
  | { kind: "idle" }
  | { kind: "pending" }
  | { kind: "sent" }
  | { kind: "error"; message: string };

// Emails a sign-in link to the invited address. Opening it proves the
// address is theirs, then brings them back here to accept.
export function VerifyEmailButton({
  email,
  returnTo,
}: {
  email: string;
  returnTo: string;
}) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  if (status.kind === "sent") {
    return (
      <p role="status" className="text-lg text-ink-soft">
        Check your email. We sent a sign-in link to {email}. Open it on this
        device to come back here and accept. It works once and expires in 15
        minutes.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Button
        type="button"
        size="lg"
        className="h-10 self-start rounded-full px-5"
        disabled={status.kind === "pending"}
        onClick={async () => {
          setStatus({ kind: "pending" });
          const { error } = await authClient.signIn.magicLink({
            email,
            callbackURL: returnTo,
            errorCallbackURL: returnTo,
          });
          setStatus(
            error
              ? {
                  kind: "error",
                  message:
                    "The sign-in link couldn't be sent, so the invitation is still waiting. Try again in a moment.",
                }
              : { kind: "sent" },
          );
        }}
      >
        {status.kind === "pending" ? "Sending…" : "Email me a sign-in link"}
      </Button>
      {status.kind === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {status.message}
        </p>
      )}
    </div>
  );
}
