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
import { ReturnPath } from "@/lib/return-path";

// "link" emails a one-time sign-in link instead of asking for the password.
type Mode = "password" | "link";

type Status =
  | { kind: "idle" }
  | { kind: "pending" }
  | { kind: "error"; message: string }
  | { kind: "link-sent"; email: string };

// Used on /login, and inline on the last step of /new. There, `next` brings
// people back to publish after Google or an emailed link, `onSignedIn`
// publishes right away after a password sign-in, and `onSwitch` swaps to the
// sign-up form in place.
export function LoginForm({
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
  const [mode, setMode] = useState<Mode>("password");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function signInWithPassword(email: string, password: string) {
    const { error } = await authClient.signIn.email({ email, password });
    if (error) {
      setStatus({
        kind: "error",
        message:
          error.status === 401
            ? "That email and password don't match an account. Check them and try again."
            : (error.message ??
              "Signing in didn't work. Try again in a moment."),
      });
      return;
    }
    if (onSignedIn) {
      onSignedIn();
      return;
    }
    router.replace(next);
    router.refresh();
  }

  async function sendLink(email: string) {
    const { error } = await authClient.signIn.magicLink({
      email,
      callbackURL: next,
      errorCallbackURL: "/login",
    });
    setStatus(
      error
        ? {
            kind: "error",
            message:
              "The sign-in link couldn't be sent. Nothing changed. Try again in a moment, or use your password.",
          }
        : { kind: "link-sent", email },
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    setStatus({ kind: "pending" });
    if (mode === "link") await sendLink(email);
    else await signInWithPassword(email, String(form.get("password") ?? ""));
  }

  if (status.kind === "link-sent") {
    return (
      <p role="status" className="text-lg text-ink-soft">
        Check your email. We sent a sign-in link to {status.email}. It works
        once and expires in 15 minutes.
      </p>
    );
  }

  const pending = status.kind === "pending";
  const error = status.kind === "error" ? status.message : null;

  return (
    <>
      <OtherSignIn google={methods.google} next={next} />
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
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
        {mode === "password" && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              aria-invalid={error !== null || undefined}
              className="h-10 bg-background"
            />
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="h-10" disabled={pending}>
          {submitLabel(mode, pending)}
        </Button>
        {methods.emailLink && (
          <button
            type="button"
            onClick={() => {
              setMode(mode === "password" ? "link" : "password");
              setStatus({ kind: "idle" });
            }}
            className="self-start text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground"
          >
            {mode === "password"
              ? "Email me a sign-in link instead"
              : "Use my password instead"}
          </button>
        )}
        <p className="text-sm text-muted-foreground">
          New here?{" "}
          {onSwitch ? (
            <button
              type="button"
              onClick={onSwitch}
              className="text-foreground underline underline-offset-2"
            >
              Create an account
            </button>
          ) : (
            <Link
              href={ReturnPath.signInHref("/signup", next)}
              className="text-foreground underline underline-offset-2"
            >
              Create an account
            </Link>
          )}
        </p>
      </form>
    </>
  );
}

function submitLabel(mode: Mode, pending: boolean): string {
  if (mode === "link") return pending ? "Sending…" : "Email me a sign-in link";
  return pending ? "Signing in…" : "Sign in";
}
