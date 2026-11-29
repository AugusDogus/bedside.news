"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

// Sign-in methods offered beside the email and password form. Each only shows
// when the server has its keys (see signInMethods in lib/auth.ts).
export function OtherSignIn({
  google,
  next,
}: {
  google: boolean;
  next: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  if (!google) return null;

  async function continueWithGoogle() {
    setPending(true);
    setError(null);
    // Navigates away to Google on success.
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: next,
      errorCallbackURL: "/login",
    });
    if (error) {
      setPending(false);
      setError(
        "Google sign-in couldn't start. Try again, or use your email and password.",
      );
    }
  }

  return (
    <div className="mb-6 flex flex-col gap-3">
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="h-10"
        disabled={pending}
        onClick={continueWithGoogle}
      >
        {pending ? "Opening Google…" : "Continue with Google"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <p className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        or
      </p>
    </div>
  );
}
