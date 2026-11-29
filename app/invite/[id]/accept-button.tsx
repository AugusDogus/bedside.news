"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { acceptInvitation, type AcceptState } from "./actions";

const initialState: AcceptState = { status: "idle" };

export function AcceptButton({ invitationId }: { invitationId: string }) {
  const [state, action, pending] = useActionState(
    () => acceptInvitation(invitationId),
    initialState,
  );
  return (
    <form action={action} className="flex flex-col gap-3">
      <Button
        type="submit"
        size="lg"
        className="h-10 self-start rounded-full px-5"
        disabled={pending}
      >
        {pending ? "Accepting…" : "Accept invitation"}
      </Button>
      {state.status === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
    </form>
  );
}
