"use client";

import { useActionState, useState, useTransition } from "react";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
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

// Where a key is used, all absolute.
export type ApiUrls = {
  // e.g. "https://bedside.news/api/pages/john/posts"
  posts: string;
  mcp: string;
  openApi: string;
};

const initialState: CreateKeyState = { status: "idle" };

export function ApiKeysSection({
  slug,
  urls,
  keys,
}: {
  slug: string;
  urls: ApiUrls;
  keys: ApiKeyView[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  // Remounts the dialog's form on each open, so it starts empty again.
  const [attempt, setAttempt] = useState(0);
  // The dialog can't be dismissed by a stray click while it shows a new key.
  const [showingKey, setShowingKey] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 text-sm text-ink-soft">
        <p>
          For scripts, shortcuts and AI assistants that post to this page. Send
          a key as{" "}
          <code className="rounded bg-surface px-1">
            Authorization: Bearer &lt;key&gt;
          </code>
          .
        </p>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
          <dt>REST</dt>
          <dd className="truncate font-mono text-xs leading-5">{urls.posts}</dd>
          <dt>MCP</dt>
          <dd className="truncate font-mono text-xs leading-5">{urls.mcp}</dd>
          <dt>Docs</dt>
          <dd className="truncate">
            <a
              href={urls.openApi}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-3 hover:text-foreground"
            >
              OpenAPI spec
            </a>
          </dd>
        </dl>
      </div>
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
                  <span className="font-mono">{key.start}…</span> ·{" "}
                  {key.detail}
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
      <Button
        type="button"
        size="lg"
        className="h-10 self-start rounded-full px-5"
        onClick={() => {
          setAttempt((n) => n + 1);
          setShowingKey(false);
          setOpen(true);
        }}
      >
        Create API key
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        disablePointerDismissal={showingKey}
      >
        <DialogContent
          showCloseButton={false}
          className="gap-0 p-6 sm:max-w-lg"
        >
          <CreateKeyFlow
            key={attempt}
            slug={slug}
            urls={urls}
            onCreated={() => setShowingKey(true)}
            onDone={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Step one names the key; step two shows it once, in full, until "Done".
function CreateKeyFlow({
  slug,
  urls,
  onCreated,
  onDone,
}: {
  slug: string;
  urls: ApiUrls;
  onCreated: () => void;
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState(
    async (prev: CreateKeyState, formData: FormData) => {
      const next = await createApiKey(slug, prev, formData);
      if (next.status === "created") onCreated();
      return next;
    },
    initialState,
  );

  if (state.status === "created") {
    return (
      <div className="flex flex-col">
        <DialogTitle className="font-serif text-2xl leading-tight font-medium">
          Save your API key
        </DialogTitle>
        <DialogDescription className="mt-1">
          Copy the key for {state.label} and keep it somewhere safe. For
          security, it won&apos;t be shown again. If you lose it, revoke it
          and create a new one.
        </DialogDescription>
        <div className="mt-6 flex flex-col gap-2">
          <Label htmlFor="new-api-key">API key</Label>
          <div className="flex items-start gap-2 rounded-lg border border-border bg-surface p-3">
            <code
              id="new-api-key"
              className="min-w-0 flex-1 font-mono text-sm break-all select-all"
            >
              {state.key}
            </code>
            <CopyButton text={state.key} label="Copy" />
          </div>
        </div>
        <Snippet
          id="new-api-key-curl"
          label="Try it from a terminal"
          text={`curl -H "Authorization: Bearer ${state.key}" ${urls.posts}`}
        />
        <Snippet
          id="new-api-key-mcp"
          label="Or connect an AI assistant over MCP"
          text={JSON.stringify(
            {
              mcpServers: {
                "bedside-news": {
                  type: "http",
                  url: urls.mcp,
                  headers: { Authorization: `Bearer ${state.key}` },
                },
              },
            },
            null,
            2,
          )}
        />
        <Button
          type="button"
          size="lg"
          className="mt-8 h-10 self-end rounded-full px-5"
          onClick={onDone}
        >
          Done
        </Button>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col">
      <DialogTitle className="font-serif text-2xl leading-tight font-medium">
        Create an API key
      </DialogTitle>
      <DialogDescription className="mt-1">
        The key can read, post, edit and delete updates on this page.
      </DialogDescription>
      <div className="mt-6 flex flex-col gap-2">
        <Label htmlFor="key-label">Name</Label>
        <Input
          id="key-label"
          name="label"
          placeholder="e.g. iPhone Shortcut"
          required
          autoFocus
          autoComplete="off"
          defaultValue={state.status === "error" ? state.label : undefined}
          aria-invalid={state.status === "error" || undefined}
          className="h-10"
        />
        <p className="text-sm text-muted-foreground">
          So you can tell keys apart later.
        </p>
      </div>
      {state.status === "error" && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {state.message}
        </p>
      )}
      <div className="mt-8 flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="h-10 rounded-full px-5"
          onClick={onDone}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="lg"
          className="h-10 rounded-full px-5"
          disabled={pending}
        >
          {pending ? "Creating…" : "Create key"}
        </Button>
      </div>
    </form>
  );
}

function Snippet({
  id,
  label,
  text,
}: {
  id: string;
  label: string;
  text: string;
}) {
  return (
    <div className="mt-6 flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-start gap-2 rounded-lg border border-border bg-surface p-3">
        <pre
          id={id}
          className="min-w-0 flex-1 font-mono text-xs break-all whitespace-pre-wrap"
        >
          {text}
        </pre>
        <CopyButton text={text} label="Copy" />
      </div>
    </div>
  );
}
