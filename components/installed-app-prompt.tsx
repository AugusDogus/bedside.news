"use client";

import { BellRing } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Device } from "@/lib/device";

// After someone adds the site to their Home Screen and opens it, nudge them to
// finish the last step with a card in place of `children` (the plain link).
// Shown only in the installed app and only while this device has no push
// subscription; permission alone isn't enough, since subscribing can still fail.
export function InstalledAppPrompt({ children }: { children: ReactNode }) {
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    if (!Device.isStandalone() || !("serviceWorker" in navigator)) return;
    let cancelled = false;
    (async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();
      if (!cancelled) setNeedsSetup(!subscription);
    })().catch((error: unknown) => {
      console.error("Checking for a push subscription failed", error);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!needsSetup) return children;
  return (
    <Link
      href="/notifications"
      className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 transition-transform duration-150 ease-out active:scale-[0.98]"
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
