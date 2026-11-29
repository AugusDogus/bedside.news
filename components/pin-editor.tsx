"use client";

import { useActionState, useState, useTransition } from "react";
import { removePin, savePin, type PinFormState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PIN_LIMITS } from "@/lib/pin-input";

export type PinDraft = {
  title: string;
  subtitle: string;
  url: string;
  postId: number | null;
};

export type PostOption = { id: number; title: string; createdAt: string };

const initialState: PinFormState = { status: "idle" };

// Same fixed timezone as the timeline, so server and browser render alike.
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "America/Chicago",
});

const textButton =
  "mt-1 text-sage-deep/70 underline decoration-1 underline-offset-[0.2em] transition-colors hover:text-sage-deep";

// For posters: edits the pinned card, or pins one when there's none.
export function PinEditor({
  slug,
  pin,
  posts,
}: {
  slug: string;
  pin: PinDraft | null;
  posts: PostOption[];
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    async (prev: PinFormState, formData: FormData) => {
      const next = await savePin(slug, prev, formData);
      if (next.status === "saved") setOpen(false);
      return next;
    },
    initialState,
  );
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [removing, startRemoving] = useTransition();

  const remove = () =>
    startRemoving(async () => {
      const result = await removePin(slug);
      if (result.status === "error") {
        setRemoveError(result.message);
      } else {
        setRemoveError(null);
        setOpen(false);
      }
    });

  const invalidField = state.status === "error" ? state.field : null;
  const values = state.status === "error" ? state.values : undefined;
  const message = state.status === "error" ? state.message : removeError;

  return (
    <>
      {pin ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={textButton}
        >
          Edit
        </button>
      ) : (
        <div className="mb-12 flex justify-center">
          <Button
            variant="outline"
            size="lg"
            className="h-9 rounded-full px-4"
            onClick={() => setOpen(true)}
          >
            Pin a link
          </Button>
        </div>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="gap-0 p-6 sm:max-w-lg"
        >
          <DialogTitle className="font-serif text-2xl leading-tight font-medium">
            {pin ? "Pinned card" : "Pin a link"}
          </DialogTitle>
          <DialogDescription className="mt-1">
            Shown above the updates for everyone with the site password.
          </DialogDescription>
          <form action={action} className="mt-6 flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="pin-title">Title</Label>
              <Input
                id="pin-title"
                name="title"
                required
                maxLength={PIN_LIMITS.title}
                placeholder="Support the family"
                defaultValue={values?.title ?? pin?.title}
                aria-invalid={invalidField === "title" || undefined}
                className="h-10"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="pin-subtitle">
                Subtitle{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <Input
                id="pin-subtitle"
                name="subtitle"
                maxLength={PIN_LIMITS.subtitle}
                defaultValue={values?.subtitle ?? pin?.subtitle}
                aria-invalid={invalidField === "subtitle" || undefined}
                className="h-10"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="pin-url">Link</Label>
              <Input
                id="pin-url"
                name="url"
                type="url"
                required
                maxLength={PIN_LIMITS.url}
                placeholder="https://"
                defaultValue={values?.url ?? pin?.url}
                aria-invalid={invalidField === "url" || undefined}
                className="h-10"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="pin-post">
                Related post{" "}
                <span className="font-normal text-muted-foreground">
                  (optional, adds a &ldquo;Read more&rdquo; link)
                </span>
              </Label>
              <select
                id="pin-post"
                name="postId"
                defaultValue={values?.postId ?? pin?.postId?.toString() ?? ""}
                aria-invalid={invalidField === "postId" || undefined}
                className="h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
              >
                <option value="">None</option>
                {posts.map((post) => (
                  <option key={post.id} value={post.id}>
                    {dateFormat.format(new Date(post.createdAt))}: {post.title}
                  </option>
                ))}
              </select>
            </div>
            {message && (
              <p role="alert" className="text-sm text-destructive">
                {message}
              </p>
            )}
            <div className="flex items-center justify-between gap-2">
              {pin ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  className="h-9 rounded-full px-4 text-destructive"
                  disabled={removing || pending}
                  onClick={remove}
                >
                  {removing ? "Removing…" : "Remove"}
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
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
                  disabled={pending || removing}
                >
                  {pending ? "Saving…" : "Save"}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
