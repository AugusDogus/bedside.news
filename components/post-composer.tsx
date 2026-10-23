"use client";

import { useActionState, useState } from "react";
import { createPost, type PostFormState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { POST_LIMITS } from "@/lib/post-limits";

const initialState: PostFormState = { status: "idle" };

export function PostComposer() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    async (prev: PostFormState, formData: FormData) => {
      const next = await createPost(prev, formData);
      if (next.status === "posted") setOpen(false);
      return next;
    },
    initialState,
  );

  if (!open) {
    return (
      <Button size="lg" className="h-9 px-4" onClick={() => setOpen(true)}>
        Post an update
      </Button>
    );
  }

  const values = state.status === "error" ? state.values : undefined;
  const invalidField = state.status === "error" ? state.field : null;
  const lastAuthor = state.status === "posted" ? state.author : undefined;

  return (
    <form
      action={action}
      className="flex max-w-xl flex-col gap-4 rounded-xl border bg-background p-5 shadow-[0_1px_0_var(--line)]"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="author">Your name</Label>
        <Input
          id="author"
          name="author"
          required
          maxLength={POST_LIMITS.author}
          autoComplete="name"
          defaultValue={values?.author ?? lastAuthor}
          aria-invalid={invalidField === "author" || undefined}
          className="h-9"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          name="title"
          required
          maxLength={POST_LIMITS.title}
          placeholder="Out of surgery"
          defaultValue={values?.title}
          aria-invalid={invalidField === "title" || undefined}
          className="h-9"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="body">
          Update{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Textarea
          id="body"
          name="body"
          maxLength={POST_LIMITS.body}
          defaultValue={values?.body}
          aria-invalid={invalidField === "body" || undefined}
          className="min-h-32"
        />
      </div>
      {state.status === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="lg" className="h-9 px-4" disabled={pending}>
          {pending ? "Posting…" : "Post update"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="h-9 px-4"
          onClick={() => setOpen(false)}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
