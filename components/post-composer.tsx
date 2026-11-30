"use client";

import { useActionState, useState } from "react";
import { createPost, type PostFormState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PHOTO_LIMITS } from "@/lib/photo-input";
import { PhotoUpload } from "@/lib/photo-upload";
import { POST_LIMITS } from "@/lib/post-limits";

const initialState: PostFormState = { status: "idle" };

// canNotify: whether push or email is configured, so the "notify" option is offered.
export function PostComposer({
  slug,
  canNotify,
}: {
  slug: string;
  canNotify: boolean;
}) {
  const [open, setOpen] = useState(false);
  // Shown in place of the form after posting, when there's something to say.
  const [notice, setNotice] = useState<string | null>(null);
  const [state, action, pending] = useActionState(
    async (prev: PostFormState, formData: FormData) => {
      const prepared = await PhotoUpload.prepare(formData, "photos");
      if (!prepared.ok) {
        return {
          status: "error",
          message: prepared.error,
          field: null,
          values: {
            title: String(formData.get("title") ?? ""),
            body: String(formData.get("body") ?? ""),
          },
        } satisfies PostFormState;
      }
      const next = await createPost(slug, prev, prepared.value);
      if (next.status === "posted") {
        if (next.notice === null) setOpen(false);
        else setNotice(next.notice);
      }
      return next;
    },
    initialState,
  );

  const values = state.status === "error" ? state.values : undefined;
  const invalidField = state.status === "error" ? state.field : null;

  return (
    <>
      <Button
        size="lg"
        className="h-8 shrink-0 rounded-full px-3 text-[0.8rem] sm:h-9 sm:px-4 sm:text-sm"
        onClick={() => setOpen(true)}
      >
        New update
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setNotice(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="gap-0 p-6 sm:max-w-lg"
        >
          <DialogTitle className="font-serif text-2xl leading-tight font-medium">
            New update
          </DialogTitle>
          <DialogDescription className="mt-1">
            Everyone with the page password will see this.
          </DialogDescription>
          {notice !== null ? (
            <div className="mt-6 flex flex-col gap-5">
              <p role="status" className="text-sm text-ink-soft">
                {notice}
              </p>
              <Button
                type="button"
                size="lg"
                className="h-9 self-end rounded-full px-4"
                onClick={() => {
                  setOpen(false);
                  setNotice(null);
                }}
              >
                Done
              </Button>
            </div>
          ) : (
            <form action={action} className="mt-6 flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  name="title"
                  required
                  autoFocus
                  maxLength={POST_LIMITS.title}
                  placeholder="Out of surgery"
                  defaultValue={values?.title}
                  aria-invalid={invalidField === "title" || undefined}
                  className="h-10"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="body">
                  Details{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                </Label>
                <Textarea
                  id="body"
                  name="body"
                  maxLength={POST_LIMITS.body}
                  defaultValue={values?.body}
                  aria-invalid={invalidField === "body" || undefined}
                  className="min-h-36"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="photos">
                  Photos{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional, up to {PHOTO_LIMITS.perPost})
                  </span>
                </Label>
                <Input
                  id="photos"
                  name="photos"
                  type="file"
                  accept="image/*"
                  multiple
                  className="h-10 py-2"
                />
              </div>
              {canNotify && (
                <div className="flex items-center gap-3">
                  <Checkbox id="notify" name="notify" />
                  <Label htmlFor="notify" className="font-normal">
                    Notify subscribers about this update
                  </Label>
                </div>
              )}
              {state.status === "error" && (
                <p role="alert" className="text-sm text-destructive">
                  {state.message}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  className="h-9 rounded-full px-4"
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  className="h-9 rounded-full px-4"
                  disabled={pending}
                >
                  {pending ? "Posting…" : "Post update"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
