import { Bell } from "lucide-react";

// Shown while the browser waits for an answer to its notification request.
// Where browsers ask varies (a pop-up, or in Chrome's "quieter messaging" mode
// only a bell beside the address, which can sit at the top or bottom), so this
// describes both rather than pointing at one spot.
export function PermissionHint() {
  return (
    <p
      role="status"
      className="permission-hint flex max-w-md items-start gap-2.5 rounded-xl bg-surface px-3.5 py-3 text-sm leading-relaxed text-ink-soft"
    >
      <Bell className="mt-0.5 size-4 shrink-0 text-tint-deep" />
      <span>
        Look for a pop-up asking to allow notifications, or a{" "}
        <strong className="font-medium text-foreground">bell icon</strong> next
        to the web address. Tap it, then choose{" "}
        <strong className="font-medium text-foreground">Allow</strong>.
      </span>
    </p>
  );
}
