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

export function LoginForm({ methods }: { methods: SignInMethods }) {
  const router = useRouter();
  const next = ReturnPath.parse(useSearchParams().get("next"));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error } = await authClient.signIn.email({
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
    });
    if (error) {
      setPending(false);
      setError(
        error.status === 401
          ? "That email and password don't match an account. Check them and try again."
          : (error.message ?? "Signing in didn't work. Try again in a moment."),
      );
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
            autoComplete="current-password"
            required
            aria-invalid={error !== null || undefined}
            className="h-10 bg-background"
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="h-10" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
        <p className="text-sm text-muted-foreground">
          New here?{" "}
          <Link
            href={ReturnPath.signInHref("/signup", next)}
            className="text-foreground underline underline-offset-2"
          >
            Create an account
          </Link>
        </p>
      </form>
    </>
  );
}
