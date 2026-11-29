"use client";

import { useActionState } from "react";
import { ColorPicker } from "@/components/color-picker";
import { TimeZoneSelect } from "@/components/time-zone-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageColor } from "@/lib/page-color";
import { createPage, type CreatePageState } from "./actions";

const initialState: CreatePageState = { status: "idle" };

export function NewPageForm() {
  const [state, action, pending] = useActionState(createPage, initialState);
  const error = state.status === "error" ? state : null;

  return (
    <form action={action} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Who is the page about?</Label>
        <Input
          id="name"
          name="name"
          placeholder="Their first name"
          autoComplete="off"
          required
          defaultValue={error?.values.name}
          aria-invalid={error?.field === "name" || undefined}
          aria-describedby="name-hint"
          className="h-10 bg-background"
        />
        <p id="name-hint" className="text-xs text-muted-foreground">
          It becomes the page&apos;s address, like bedside.news/john.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="viewerPassword">Password for readers</Label>
        <Input
          id="viewerPassword"
          name="viewerPassword"
          autoComplete="off"
          required
          defaultValue={error?.values.viewerPassword}
          aria-invalid={error?.field === "viewerPassword" || undefined}
          aria-describedby="viewerPassword-hint"
          className="h-10 bg-background"
        />
        <p id="viewerPassword-hint" className="text-xs text-muted-foreground">
          Share it with friends and family so they can read updates. It
          isn&apos;t case sensitive. Don&apos;t reuse a password you use
          elsewhere.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="timeZone">Time zone</Label>
        <TimeZoneSelect
          id="timeZone"
          name="timeZone"
          defaultValue={error?.values.timeZone}
          invalid={error?.field === "timeZone"}
        />
      </div>

      <ColorPicker
        key={error?.values.color}
        defaultValue={PageColor.parse(error?.values.color) ?? PageColor.default}
        invalid={error?.field === "color"}
      />

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error.message}
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        className="h-10 self-start rounded-full px-5"
        disabled={pending}
      >
        {pending ? "Creating…" : "Create page"}
      </Button>
    </form>
  );
}
