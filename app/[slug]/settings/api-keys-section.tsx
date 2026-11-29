"use client";

import { useActionState, useState, useTransition } from "react";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createApiKey,
  revokeApiKey,
  type CreateKeyState,
} from "./api-key-actions";

export type ApiKeyView = {
  id: string;
  label: string;
  start: string;
  // Already formatted, e.g. "Created Oct 24 · Last used Oct 25".
  detail: string;
};

const initialState: CreateKeyState = { status: "idle" };

export function ApiKeysSection({
  slug,
  apiBase,
  keys,
}: {
  slug: string;
  // e.g. "https://bedside.news/api/pages/john"
  apiBase: string;
  keys: ApiKeyView[];
}) {
  const [state, action, pending] = useActionState(
    createApiKey.bind(null, slug),
    initialState,
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-ink-soft">
        For scripts and shortcuts that post to this page. Send a key as{" "}
        <code className="rounded bg-surface px-1">
          Authorization: Bearer &lt;key&gt;
        </code>{" "}
        to <code className="rounded bg-surface px-1">{apiBase}/posts</code>.
      </p>
      {keys.length > 0 && (
        <ul className="divide-y divide-border border-y border-border">
          {keys.map((key) => (
            <li
              key={key.id}
              className="flex items-center justify-between gap-4 py-3"
            >
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{key.label}</span>
                <span className="truncate text-sm text-muted-foreground">
                  {key.start}… · {key.detail}
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() =>
                  startTransition(async () => {
                    setError(null);
                    const result = await revokeApiKey(slug, key.id);
                    if (!result.ok) setError(result.message);
                  })
                }
              >
                Revoke
              </Button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <form action={action} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="key-label">New key</Label>
          <div className="flex gap-2">
            <Input
              id="key-label"
              name="label"
              placeholder="What will use it?"
              required
              autoComplete="off"
              key={state.status === "created" ? state.key : "form"}
              defaultValue={state.status === "error" ? state.label : undefined}
              aria-invalid={state.status === "error" || undefined}
              className="h-10 bg-background"
            />
            <Button
              type="submit"
              size="lg"
              className="h-10 rounded-full px-5"
              disabled={pending}
            >
              {pending ? "Creating…" : "Create"}
            </Button>
          </div>
        </div>
        {state.status === "error" && (
          <p role="alert" className="text-sm text-destructive">
            {state.message}
          </p>
        )}
        {state.status === "created" && (
          <div role="status" className="flex flex-col gap-2 text-sm">
            <p className="text-ink-soft">
              Here&apos;s the key for {state.label}. Copy it now: it won&apos;t
              be shown again.
            </p>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-md bg-surface px-2 py-1.5">
                {state.key}
              </code>
              <CopyButton text={state.key} label="Copy" />
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
