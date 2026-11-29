"use client";

import { BellRing, Check, Copy } from "lucide-react";
import { track } from "@vercel/analytics";
import { useEffect, useState } from "react";
import {
  IosInstallGuide,
  type GuidePage,
} from "@/components/ios-install-guide";
import { PermissionHint } from "@/components/permission-hint";
import { Button } from "@/components/ui/button";
import {
  useDevice,
  usePushSubscription,
} from "@/components/use-push-subscription";

export function NotificationsSetup({
  slug,
  page,
  vapidPublicKey,
}: {
  slug: string;
  // Shown in the iPhone Home Screen walkthrough.
  page: GuidePage;
  vapidPublicKey: string;
}) {
  const device = useDevice();

  switch (device) {
    case "server":
      return <div className="h-40" />;
    case "ios-safari-26":
    case "ios-safari-legacy":
      return (
        <section className="flex flex-col gap-8">
          <Lead>
            On iPhone, notifications only work once the site is on your Home
            Screen. It takes about 20 seconds:
          </Lead>
          <IosInstallGuide
            legacy={device === "ios-safari-legacy"}
            page={page}
          />
          <TrackOnce
            name="iPhone guide viewed"
            ios={device === "ios-safari-legacy" ? "legacy" : "26"}
          />
        </section>
      );
    case "ios-other-browser":
      return <OpenInSafari />;
    case "ios-too-old":
      return (
        <Lead>
          Notifications need iOS 16.4 or newer. Update your iPhone in Settings →
          General → Software Update, then come back here.
        </Lead>
      );
    case "unsupported":
      return (
        <Lead>
          This browser can&apos;t show notifications. Try Chrome, Safari, Edge,
          or Firefox.
        </Lead>
      );
    case "supported":
      return <PushControls slug={slug} vapidPublicKey={vapidPublicKey} />;
  }
}

function PushControls({
  slug,
  vapidPublicKey,
}: {
  slug: string;
  vapidPublicKey: string;
}) {
  const { state, busy, awaitingAnswer, notice, turnOn, turnOff, test } =
    usePushSubscription(slug, vapidPublicKey, "page");

  return (
    <section className="flex max-w-md flex-col gap-6">
      {state.kind === "checking" && <div className="h-24" />}

      {state.kind === "off" && (
        <>
          <Lead>
            Get a notification on this device whenever there&apos;s an important
            update. You can turn it off anytime.
          </Lead>
          <Button
            size="lg"
            className="h-11 gap-2 self-start rounded-full px-5 text-[0.95rem] active:scale-[0.97] has-data-[icon=inline-start]:pl-4"
            disabled={busy}
            onClick={turnOn}
          >
            <BellRing data-icon="inline-start" />
            {busy ? "Turning on…" : "Turn on notifications"}
          </Button>
          {awaitingAnswer && <PermissionHint />}
        </>
      )}

      {state.kind === "denied" && (
        <Lead>
          Notifications are blocked for this site. To allow them, open your
          browser or phone settings, find notifications for bedside.news (or the
          John app), and switch them on. Then reload this page.
        </Lead>
      )}

      {state.kind === "on" && (
        <>
          <p className="flex items-center gap-2 text-lg font-medium">
            <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Check className="size-4" strokeWidth={3} />
            </span>
            Notifications are on for this device
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="lg"
              className="h-10 rounded-full px-4 active:scale-[0.97]"
              disabled={busy}
              onClick={() => test(state.subscription)}
            >
              Send a test
            </Button>
            <Button
              variant="ghost"
              size="lg"
              className="h-10 rounded-full px-4 text-muted-foreground"
              disabled={busy}
              onClick={() => turnOff(state.subscription)}
            >
              Turn off
            </Button>
          </div>
        </>
      )}

      {notice && (
        <p
          role={notice.tone === "error" ? "alert" : "status"}
          className={
            notice.tone === "error"
              ? "text-sm text-destructive"
              : "text-sm text-ink-soft"
          }
        >
          {notice.text}
        </p>
      )}
    </section>
  );
}

function OpenInSafari() {
  const [copied, setCopied] = useState(false);
  return (
    <section className="flex max-w-md flex-col gap-5">
      <Lead>
        On iPhone, notifications work best from Safari. Copy the link, open
        Safari, paste it into the address bar, and come back to this page.
      </Lead>
      <Button
        variant="secondary"
        size="lg"
        className="h-10 gap-2 self-start rounded-full px-4 active:scale-[0.97] has-data-[icon=inline-start]:pl-3.5"
        onClick={async () => {
          // This page's own address, so Safari opens the same page.
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
        }}
      >
        {copied ? (
          <Check data-icon="inline-start" />
        ) : (
          <Copy data-icon="inline-start" />
        )}
        {copied ? "Copied" : "Copy link"}
      </Button>
    </section>
  );
}

// Records one analytics event when shown.
function TrackOnce({ name, ios }: { name: string; ios: string }) {
  useEffect(() => {
    track(name, { ios });
  }, [name, ios]);
  return null;
}

function Lead({ children }: { children: React.ReactNode }) {
  return (
    <p className="max-w-md text-lg leading-relaxed text-ink-soft">{children}</p>
  );
}
