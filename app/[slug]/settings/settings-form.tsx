"use client";

import { useActionState } from "react";
import { ColorPicker } from "@/components/color-picker";
import { TimeZoneSelect } from "@/components/time-zone-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageColor } from "@/lib/page-color";
import { PAGE_LIMITS } from "@/lib/page-input";
import {
  saveSettings,
  type SettingsState,
  type SettingsValues,
} from "./actions";

const initialState: SettingsState = { status: "idle" };

export function SettingsForm({
  slug,
  saved,
}: {
  slug: string;
  saved: SettingsValues;
}) {
  const [state, action, pending] = useActionState(
    saveSettings.bind(null, slug),
    initialState,
  );
  const error = state.status === "error" ? state : null;
  const values = error?.values ?? saved;
  const invalid = (field: keyof SettingsValues) =>
    error?.field === field || undefined;

  return (
    <form action={action} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          name="name"
          required
          maxLength={PAGE_LIMITS.name}
          defaultValue={values.name}
          aria-invalid={invalid("name")}
          aria-describedby="name-hint"
          className="h-10 bg-background"
        />
        <p id="name-hint" className="text-xs text-muted-foreground">
          Shown in the headline: &ldquo;How {values.name || "they're"} is
          doing.&rdquo; The address stays bedside.news/{slug}.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          name="title"
          maxLength={PAGE_LIMITS.title}
          defaultValue={values.title}
          aria-invalid={invalid("title")}
          aria-describedby="title-hint"
          className="h-10 bg-background"
        />
        <p id="title-hint" className="text-xs text-muted-foreground">
          Shown at the top of the page, in link previews and in notifications.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="viewerPassword">
          Password for readers
          <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id="viewerPassword"
          name="viewerPassword"
          autoComplete="off"
          defaultValue={values.viewerPassword}
          aria-invalid={invalid("viewerPassword")}
          aria-describedby="viewerPassword-hint"
          className="h-10 bg-background"
        />
        <p id="viewerPassword-hint" className="text-xs text-muted-foreground">
          Leave it blank so anyone with the link can read. A new password needs
          at least {PAGE_LIMITS.viewerPasswordMin} characters. Changing it
          signs out everyone who entered the old one. They&apos;ll need the new
          password to keep reading.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="timeZone">Time zone</Label>
        <TimeZoneSelect
          id="timeZone"
          name="timeZone"
          defaultValue={values.timeZone}
          invalid={error?.field === "timeZone"}
        />
        <p className="text-xs text-muted-foreground">
          Post times are shown in this time zone.
        </p>
      </div>

      <ColorPicker
        // Remounts after a failed save so the picked color stays selected.
        key={values.color}
        defaultValue={PageColor.parse(values.color) ?? PageColor.default}
        invalid={error?.field === "color"}
      />

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error.message}
        </p>
      )}
      {state.status === "saved" && (
        <p role="status" className="text-sm text-tint-deep">
          Saved.
          {state.password === "changed" &&
            " Readers will need the new password next time they visit."}
          {state.password === "removed" &&
            " Anyone with the link can read the page now."}
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        className="h-10 self-start rounded-full px-5"
        disabled={pending}
      >
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}
