"use client";

import { track } from "@vercel/analytics";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  isPushSubscribed,
  removePushSubscription,
  savePushSubscription,
  sendTestPush,
} from "@/app/[slug]/notifications/actions";
import { Device } from "@/lib/device";

export type PushState =
  | { kind: "checking" }
  | { kind: "off" }
  | { kind: "denied" }
  | { kind: "on"; subscription: PushSubscription };

export type PushNotice = { tone: "ok" | "error"; text: string } | null;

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

// What this browser can do about push, or "server" before hydration.
export function useDevice(): Device | "server" {
  return useSyncExternalStore<Device | "server">(
    noopSubscribe,
    detectWithDevPreview,
    () => "server",
  );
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

// Push subscription state and actions for this device. Only call on devices
// where Device.detect() is "supported". `where` labels analytics events.
export function usePushSubscription(
  slug: string,
  vapidPublicKey: string,
  where: "home" | "page",
) {
  const [state, setState] = useState<PushState>({ kind: "checking" });
  const [busy, setBusy] = useState(false);
  // True while the browser is showing (or quietly holding) its permission
  // request, so the UI can tell people where to look.
  const [awaitingAnswer, setAwaitingAnswer] = useState(false);
  const [notice, setNotice] = useState<PushNotice>(null);
  // Kept from mount so turnOn can call subscribe() without awaiting first.
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const registration = await navigator.serviceWorker.register("/sw.js");
      registrationRef.current = registration;
      const existing = await registration.pushManager.getSubscription();
      // The browser has one subscription for every page it follows, so ask
      // whether this page is one of them.
      const forThisPage =
        existing !== null && (await isPushSubscribed(slug, existing.endpoint));
      if (cancelled) return;
      if (existing && forThisPage) {
        setState({ kind: "on", subscription: existing });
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
  }, [slug]);

  async function turnOn() {
    const registration = registrationRef.current;
    if (registration === null) {
      setNotice({
        tone: "error",
        text: "Still getting ready. Wait a second and tap again.",
      });
      return;
    }
    setBusy(true);
    setAwaitingAnswer(Notification.permission === "default");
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
              text: "Notifications are allowed, but this device couldn't sign up for them. Nothing was changed. Close the app or browser completely, reopen it, and try again.",
            });
          } else {
            setNotice({
              tone: "error",
              text: "Notifications weren't turned on. Tap again and choose Allow.",
            });
          }
          return;
        }
        throw error;
      } finally {
        setAwaitingAnswer(false);
      }
      const saved = await savePushSubscription(slug, subscription.toJSON());
      if (!saved.ok) {
        await subscription.unsubscribe();
        setNotice({ tone: "error", text: saved.message });
        return;
      }
      setState({ kind: "on", subscription });
      track("Notifications on", {
        where,
        installed_app: Device.isStandalone(),
      });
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
      const { usedByOtherPages } = await removePushSubscription(
        slug,
        subscription.endpoint,
      );
      // Other pages share this browser's subscription; keep it for them.
      if (!usedByOtherPages) await subscription.unsubscribe();
      setState({ kind: "off" });
      track("Notifications off", { where });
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
    const result = await sendTestPush(slug, subscription.endpoint);
    setBusy(false);
    setNotice(
      result.ok
        ? { tone: "ok", text: "Test sent. It should appear in a few seconds." }
        : { tone: "error", text: result.message },
    );
  }

  return { state, busy, awaitingAnswer, notice, turnOn, turnOff, test };
}
