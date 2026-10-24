"use client";

import { BellRing } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Device } from "@/lib/device";

const noopSubscribe = () => () => {};

// After someone adds the site to their Home Screen and opens it, nudge them to
// finish the last step. Hidden in browser tabs and once they've answered.
function shouldShow(): boolean {
  return (
    Device.isStandalone() &&
    "Notification" in window &&
    Notification.permission === "default"
  );
}

export function InstalledAppPrompt() {
  const show = useSyncExternalStore(noopSubscribe, shouldShow, () => false);
  if (!show) return null;
  return (
    <Link
      href="/notifications"
      className="mb-2 flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 transition-transform duration-150 ease-out active:scale-[0.98]"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <BellRing className="size-4" />
      </span>
      <span className="flex flex-col">
        <span className="font-medium">One last step</span>
        <span className="text-sm text-ink-soft">
          Turn on notifications for new updates
        </span>
      </span>
    </Link>
  );
}
