"use client";

import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};
const ZONES = Intl.supportedValuesOf("timeZone");

// Picks the device's own zone when there's no saved value. The server can't
// know it, so the select renders once the browser has it.
export function TimeZoneSelect({
  id,
  name,
  defaultValue,
  invalid,
}: {
  id: string;
  name: string;
  defaultValue?: string;
  invalid?: boolean;
}) {
  const deviceZone = useSyncExternalStore(
    noopSubscribe,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => null,
  );
  const initial = defaultValue || deviceZone;
  if (initial === null) {
    return <div className="h-10 rounded-lg border border-input" />;
  }
  return (
    <select
      id={id}
      name={name}
      defaultValue={initial}
      aria-invalid={invalid || undefined}
      className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
    >
      {ZONES.map((zone) => (
        <option key={zone} value={zone}>
          {zone.replaceAll("_", " ")}
        </option>
      ))}
    </select>
  );
}
