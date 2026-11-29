"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { leavePage, type LeaveState } from "./leave-actions";

const initialState: LeaveState = { status: "idle" };

export function LeavePageButton({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(
    () => leavePage(slug),
    initialState,
  );
  return (
    <form action={action} className="flex flex-col gap-3">
      <p className="text-sm text-ink-soft">
        You&apos;ll stop being able to post here. You can still read the page
        with its password.
      </p>
      <Button
        type="submit"
        variant="outline"
        size="lg"
        className="h-10 self-start rounded-full px-5"
        disabled={pending}
      >
        {pending ? "Leaving…" : "Leave this page"}
      </Button>
      {state.status === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
    </form>
  );
}
