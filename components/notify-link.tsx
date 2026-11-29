"use client";

import { BellRing, Check } from "lucide-react";
import Link from "next/link";
import { PermissionHint } from "@/components/permission-hint";
import {
  useDevice,
  usePushSubscription,
} from "@/components/use-push-subscription";
import { Device } from "@/lib/device";

const LABEL = "Get notified about new updates";

// The home page's notifications entry point. Where the browser can subscribe
// directly (Android, computers, the installed iPhone app) it turns notifications
// on in place; elsewhere (iPhone in Safari, unsupported browsers) it links to
// /[slug]/notifications, which has the walkthrough or explanation.
export function NotifyLink({
  slug,
  vapidPublicKey,
  linkClassName,
}: {
  slug: string;
  vapidPublicKey: string;
  linkClassName: string;
}) {
  const device = useDevice();
  if (device !== "supported") {
    return (
      <Link href={`/${slug}/notifications`} className={linkClassName}>
        {LABEL}
      </Link>
    );
  }
  return (
    <InPlaceNotify
      slug={slug}
      vapidPublicKey={vapidPublicKey}
      linkClassName={linkClassName}
    />
  );
}

function InPlaceNotify({
  slug,
  vapidPublicKey,
  linkClassName,
}: {
  slug: string;
  vapidPublicKey: string;
  linkClassName: string;
}) {
  const { state, busy, awaitingAnswer, notice, turnOn } = usePushSubscription(
    slug,
    vapidPublicKey,
    "home",
  );

  if (state.kind === "on") {
    return (
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.95rem] text-ink-soft">
        <span className="flex items-center gap-1.5">
          <Check className="size-4 text-sage-deep" strokeWidth={2.5} />
          Notifications are on for this device
        </span>
        <Link href={`/${slug}/notifications`} className={linkClassName}>
          Manage
        </Link>
      </p>
    );
  }

  if (state.kind === "denied") {
    return (
      <Link href={`/${slug}/notifications`} className={linkClassName}>
        Notifications are blocked. See how to turn them on
      </Link>
    );
  }

  // In the installed iPhone/Android app, this is the last step after
  // installing, so give it more presence than a text link.
  const trigger = Device.isStandalone() ? (
    <button
      type="button"
      onClick={turnOn}
      disabled={busy || state.kind === "checking"}
      className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 text-left transition-transform duration-150 ease-out active:scale-[0.98] disabled:opacity-70"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <BellRing className="size-4" />
      </span>
      <span className="flex flex-col">
        <span className="font-medium">One last step</span>
        <span className="text-sm text-ink-soft">
          {busy ? "Turning on…" : "Tap to turn on notifications"}
        </span>
      </span>
    </button>
  ) : (
    <button
      type="button"
      onClick={turnOn}
      disabled={busy || state.kind === "checking"}
      className={linkClassName}
    >
      {busy ? "Turning on…" : LABEL}
    </button>
  );

  return (
    <div className="flex flex-col items-start gap-3">
      {trigger}
      {awaitingAnswer && <PermissionHint />}
      {notice?.tone === "error" && (
        <p role="alert" className="max-w-md text-sm text-destructive">
          {notice.text}
        </p>
      )}
    </div>
  );
}
