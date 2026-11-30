"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { enter, type EnterState } from "./actions";

const initialState: EnterState = { status: "idle" };

function minutes(count: number): string {
  return `${count} ${count === 1 ? "minute" : "minutes"}`;
}

function messageFor(state: EnterState): string | null {
  switch (state.status) {
    case "idle":
      return null;
    case "wrong-password":
      return "That password isn't right. Ask whoever shared this page with you.";
    case "page-gone":
      return "This page no longer exists. Ask whoever shared it with you for the new address.";
    case "too-many-guesses":
      return `Too many wrong passwords. Wait ${minutes(state.retryAfterMinutes)} and try again, or ask whoever shared this page for the password.`;
    case "page-locked":
      return `This page has had too many wrong passwords from different places, so it's closed to new readers for ${minutes(state.retryAfterMinutes)}. People who already entered the password can still read it. Ask whoever shared this page with you.`;
  }
}

export function EnterForm({ slug, title }: { slug: string; title: string }) {
  const [state, action, pending] = useActionState(
    enter.bind(null, slug),
    initialState,
  );
  const error = messageFor(state);

  return (
    <form action={action} className="flex flex-col gap-3">
      {/* Without a username field, Safari treats this as a sign-up form and
          offers "Use Strong Password?". The page title keeps each page's
          saved password separate in password managers. */}
      <input
        type="text"
        name="username"
        autoComplete="username"
        defaultValue={title}
        hidden
        readOnly
      />
      <Label htmlFor="password" className="sr-only">
        Password
      </Label>
      <div className="flex gap-2">
        <Input
          id="password"
          name="password"
          type="password"
          placeholder="Password"
          autoComplete="current-password"
          autoFocus
          required
          aria-invalid={error !== null || undefined}
          aria-describedby={error ? "password-error" : undefined}
          className="h-10 bg-background"
        />
        <Button
          type="submit"
          size="lg"
          className="h-10 px-4"
          disabled={pending}
        >
          Enter
        </Button>
      </div>
      {error && (
        <p id="password-error" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
