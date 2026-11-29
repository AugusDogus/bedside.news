"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SMS_BRAND } from "@/lib/sms-text";
import { subscribe, type SubscribeState } from "./actions";

const initialState: SubscribeState = { status: "idle" };

export function SubscribeForm({
  slug,
  pageTitle,
}: {
  slug: string;
  pageTitle: string;
}) {
  const [state, action, pending] = useActionState(
    subscribe.bind(null, slug),
    initialState,
  );

  if (state.status === "subscribed") {
    return (
      <p role="status" className="text-lg text-ink-soft">
        You&apos;re subscribed. We sent a confirmation text to {state.phone}.
        Reply STOP anytime to unsubscribe.
      </p>
    );
  }

  const error = state.status === "error" ? state : null;

  return (
    <form action={action} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Label htmlFor="phone">Mobile number</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="(850) 555-0123"
          required
          defaultValue={error?.phone}
          aria-invalid={error?.field === "phone" || undefined}
          className="h-10 bg-background"
        />
      </div>

      <div className="flex gap-3">
        <Checkbox
          id="consent"
          name="consent"
          aria-invalid={error?.field === "consent" || undefined}
          className="mt-0.5"
        />
        <Label
          htmlFor="consent"
          className="block text-sm leading-relaxed font-normal text-ink-soft select-auto"
        >
          I agree to receive text messages from {SMS_BRAND} when {pageTitle} has
          a new update.
        </Label>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        By providing your phone number, you agree to receive SMS update
        notifications from {SMS_BRAND}. Message frequency may vary. Standard
        Message and Data Rates may apply. Reply STOP to opt out of texts from
        every {SMS_BRAND} page. Reply HELP for help. We will not share mobile
        information with third parties for promotional or marketing purposes.
        See our{" "}
        <Link href="/privacy" className="underline underline-offset-2">
          Privacy Policy
        </Link>{" "}
        and{" "}
        <Link href="/terms#sms" className="underline underline-offset-2">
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
