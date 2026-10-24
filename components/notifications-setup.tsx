"use client";

import { BellRing, Check, Copy } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  removePushSubscription,
  savePushSubscription,
  sendTestPush,
} from "@/app/notifications/actions";
import { IosInstallGuide } from "@/components/ios-install-guide";
import { Button } from "@/components/ui/button";
import { Device } from "@/lib/device";

type PushState =
  | { kind: "checking" }
  | { kind: "off" }
  | { kind: "denied" }
  | { kind: "on"; subscription: PushSubscription };

type Notice = { tone: "ok" | "error"; text: string } | null;

const noopSubscribe = () => () => {};

// In development, ?preview=<device> shows that device's screen on any browser.
// The NODE_ENV check is compiled away in production builds.
function detectWithDevPreview(): Device {
  if (process.env.NODE_ENV === "development") {
    const preview = new URLSearchParams(window.location.search).get("preview");
    const match = Device.previewDevices.find((d) => d === preview);
    if (match) return match;
  }
  return Device.detect();
}

// The VAPID public key arrives base64url-encoded; PushManager wants bytes.
function base64UrlToBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64Url + "=".repeat((4 - (base64Url.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function NotificationsSetup({
  vapidPublicKey,
}: {
  vapidPublicKey: string;
}) {
  const device = useSyncExternalStore<Device | "server">(
    noopSubscribe,
    detectWithDevPreview,
    () => "server",
  );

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
          <IosInstallGuide legacy={device === "ios-safari-legacy"} />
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
      return <PushControls vapidPublicKey={vapidPublicKey} />;
  }
}

function PushControls({ vapidPublicKey }: { vapidPublicKey: string }) {
  const [state, setState] = useState<PushState>({ kind: "checking" });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  // Kept from mount so turnOn can call subscribe() without awaiting first.
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const registration = await navigator.serviceWorker.register("/sw.js");
      registrationRef.current = registration;
      const existing = await registration.pushManager.getSubscription();
      if (cancelled) return;
      if (existing) {
        setState({ kind: "on", subscription: existing });
        // Re-save in case the server lost it; harmless if it's already there.
        void savePushSubscription(existing.toJSON());
      } else {
        setState({
          kind: Notification.permission === "denied" ? "denied" : "off",
        });
      }
    })().catch((error: unknown) => {
      console.error("Checking notification status failed", error);
      if (!cancelled) setState({ kind: "off" });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function turnOn() {
    const registration = registrationRef.current;
    if (registration === null) {
      setNotice({
        tone: "error",
        text: "Still getting ready. Wait a second and tap the button again.",
      });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      // subscribe() must be the first await after the tap: Safari only allows
      // it during the tap, and it shows the permission prompt itself.
      let subscription: PushSubscription;
      try {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64UrlToBytes(vapidPublicKey),
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "NotAllowedError") {
          if (Notification.permission === "denied") {
            setState({ kind: "denied" });
          } else if (Notification.permission === "granted") {
            // Allowed, but the device couldn't register with its push service.
            console.error(
              "Push subscribe rejected despite granted permission",
              error,
            );
            setNotice({
              tone: "error",
              text: "Notifications are allowed, but this device couldn't sign up for them. Nothing was changed. Close the app completely, reopen it, and try again.",
            });
          } else {
            setNotice({
              tone: "error",
              text: "Notifications weren't turned on. Tap the button again and choose Allow.",
            });
          }
          return;
        }
        throw error;
      }
      const saved = await savePushSubscription(subscription.toJSON());
      if (!saved.ok) {
        await subscription.unsubscribe();
        setNotice({ tone: "error", text: saved.message });
        return;
      }
      setState({ kind: "on", subscription });
      setNotice({
        tone: "ok",
        text: "You're all set. We'll notify this device about new updates.",
      });
    } catch (error) {
      console.error("Turning on notifications failed", error);
      setNotice({
        tone: "error",
        text: "Something went wrong turning on notifications. Nothing was changed. Try again, and if it keeps happening, restart the app or browser.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function turnOff(subscription: PushSubscription) {
    setBusy(true);
    setNotice(null);
    try {
      await removePushSubscription(subscription.endpoint);
      await subscription.unsubscribe();
      setState({ kind: "off" });
      setNotice({ tone: "ok", text: "Notifications are off for this device." });
    } catch (error) {
      console.error("Turning off notifications failed", error);
      setNotice({
        tone: "error",
        text: "Couldn't turn notifications off. Try again in a moment.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function test(subscription: PushSubscription) {
    setBusy(true);
    setNotice(null);
    const result = await sendTestPush(subscription.toJSON());
    setBusy(false);
    setNotice(
      result.ok
        ? { tone: "ok", text: "Test sent. It should appear in a few seconds." }
        : { tone: "error", text: result.message },
    );
  }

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
        </>
      )}

      {state.kind === "denied" && (
        <Lead>
          Notifications are blocked for this site. To allow them, open your
          browser or phone settings, find notifications for bedside.news (or
          the John app), and switch them on. Then reload this page.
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
          await navigator.clipboard.writeText(
            "https://bedside.news/notifications",
          );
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

function Lead({ children }: { children: React.ReactNode }) {
  return (
    <p className="max-w-md text-lg leading-relaxed text-ink-soft">{children}</p>
  );
}
