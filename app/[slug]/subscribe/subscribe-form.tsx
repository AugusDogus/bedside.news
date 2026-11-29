"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { subscribe, type SubscribeState } from "./actions";

const initialState: SubscribeState = { status: "idle" };

export function SubscribeForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(
    subscribe.bind(null, slug),
    initialState,
  );

  if (state.status === "confirmation_sent") {
    return (
      <p role="status" className="text-lg text-ink-soft">
        Almost done. We sent an email to {state.email}. Open the link in it to
        start getting updates.
      </p>
    );
  }
  if (state.status === "already_subscribed") {
    return (
      <p role="status" className="text-lg text-ink-soft">
        {state.email} already gets email updates for this page. Every email has
        a link to stop them.
      </p>
    );
  }

  const error = state.status === "error" ? state : null;

  return (
    <form action={action} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email address</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          required
          defaultValue={error?.email}
          aria-invalid={error?.field === "email" || undefined}
          className="h-10 bg-background"
        />
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        We&apos;ll email you to confirm, then only when there&apos;s a new
        update. Every email has a link to stop them. See our{" "}
        <Link href="/privacy" className="underline underline-offset-2">
          Privacy Policy
        </Link>{" "}
        and{" "}
        <Link href="/terms" className="underline underline-offset-2">
          Terms
        </Link>
        .
      </p>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error.message}
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        className="h-10 self-start rounded-full px-5"
        disabled={pending}
      >
        {pending ? "Subscribing…" : "Subscribe"}
      </Button>
    </form>
  );
}
