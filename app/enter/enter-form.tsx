"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { enter, type EnterState } from "./actions";

const initialState: EnterState = { status: "idle" };

export function EnterForm() {
  const [state, action, pending] = useActionState(enter, initialState);
  const isWrong = state.status === "wrong-password";

  return (
    <form action={action} className="flex flex-col gap-3">
      {/* Without a username field, Safari treats this as a sign-up form and
          offers "Use Strong Password?". This makes it a normal sign-in. */}
      <input
        type="text"
        name="username"
        autoComplete="username"
        defaultValue="John's Health Updates"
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
          aria-invalid={isWrong || undefined}
          aria-describedby={isWrong ? "password-error" : undefined}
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
      {isWrong && (
        <p id="password-error" className="text-sm text-destructive">
          That password isn&apos;t right. Ask whoever shared this site with you.
        </p>
      )}
    </form>
  );
}
