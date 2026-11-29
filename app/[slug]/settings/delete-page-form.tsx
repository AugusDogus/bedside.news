"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deletePage, type DeleteState } from "./delete-actions";

const initialState: DeleteState = { status: "idle" };

export function DeletePageForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(
    deletePage.bind(null, slug),
    initialState,
  );
  return (
    <form action={action} className="flex flex-col gap-4">
      <p className="text-sm text-ink-soft">
        Deletes every update, photo and subscriber, and signs everyone out of
        the page. This can&apos;t be undone.
      </p>
      <div className="flex flex-col gap-2">
        <Label htmlFor="confirm-delete">
          Type <span className="font-mono">{slug}</span> to confirm
        </Label>
        <Input
          id="confirm-delete"
          name="confirm"
          autoComplete="off"
          required
          aria-invalid={state.status === "error" || undefined}
          className="h-10 bg-background"
        />
      </div>
      {state.status === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
      <Button
        type="submit"
        variant="destructive"
        size="lg"
        className="h-10 self-start rounded-full px-5"
        disabled={pending}
      >
        {pending ? "Deleting…" : "Delete this page"}
      </Button>
    </form>
  );
}
