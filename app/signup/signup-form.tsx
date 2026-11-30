"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { OtherSignIn } from "@/components/other-sign-in";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SignInMethods } from "@/lib/auth";
import { authClient } from "@/lib/auth-client";
import { USER_NAME_MAX } from "@/lib/email-text";
import { ReturnPath } from "@/lib/return-path";

// Used on /signup, and inline on the last step of /new (see LoginForm for
// what `next`, `onSignedIn` and `onSwitch` do there).
export function SignupForm({
  methods,
  next: nextProp,
  onSignedIn,
  onSwitch,
}: {
  methods: SignInMethods;
  next?: string;
  onSignedIn?: () => void;
  onSwitch?: () => void;
}) {
  const router = useRouter();
  const searchNext = useSearchParams().get("next");
  const next = nextProp ?? ReturnPath.parse(searchNext);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error } = await authClient.signUp.email({
      name: String(form.get("name") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      password: String(form.get("password") ?? ""),
    });
    if (error) {
      setPending(false);
      setError(
        error.status === 422
          ? "There's already an account with that email. Sign in instead."
          : (error.message ??
              "Your account couldn't be created. Try again in a moment."),
      );
      return;
    }
    if (onSignedIn) {
      onSignedIn();
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <>
      <OtherSignIn google={methods.google} next={next} />
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Your name</Label>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            required
            maxLength={USER_NAME_MAX}
            className="h-10 bg-background"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="h-10 bg-background"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
            aria-describedby="password-hint"
            className="h-10 bg-background"
          />
          <p id="password-hint" className="text-xs text-muted-foreground">
            At least 10 characters.
          </p>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="h-10" disabled={pending}>
          {pending ? "Creating your account…" : "Create account"}
        </Button>
        <p className="text-sm text-muted-foreground">
          Already have an account?{" "}
          {onSwitch ? (
            <button
              type="button"
              onClick={onSwitch}
              className="text-foreground underline underline-offset-2"
            >
              Sign in
            </button>
          ) : (
            <Link
              href={ReturnPath.signInHref("/login", next)}
              className="text-foreground underline underline-offset-2"
            >
              Sign in
            </Link>
          )}
        </p>
      </form>
    </>
  );
}
