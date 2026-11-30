"use server";

import { redirect } from "next/navigation";
import { ClientIp } from "@/lib/client-ip";
import { Pages, type Page } from "@/lib/pages";
import { Push } from "@/lib/push";
import { PushSubscriptionInput } from "@/lib/push-subscription";
import { Viewer } from "@/lib/viewer";

export type PushActionResult = { ok: true } | { ok: false; message: string };

// Only people who can read the page may subscribe to it.
async function requireReader(slug: string): Promise<Page> {
  const page = await Pages.find(slug);
  if (page === null) redirect("/");
  if (!Viewer.canRead(await Viewer.of(page))) redirect(`/${page.slug}/enter`);
  return page;
}

export async function savePushSubscription(
  slug: string,
  subscription: unknown,
): Promise<PushActionResult> {
  const page = await requireReader(slug);
  const parsed = PushSubscriptionInput.parse(subscription);
  if (parsed === null) {
    console.error(
      "savePushSubscription: browser sent an unrecognized subscription or an unknown push service",
    );
    return {
      ok: false,
      message:
        "Your browser sent something unexpected, so notifications aren't on yet. Try again, or try a different browser.",
    };
  }
  try {
    const saved = await Push.save(page.id, parsed, await ClientIp.current());
    if (!saved.ok) {
      return {
        ok: false,
        message:
          saved.reason === "page_full"
            ? "This page already notifies as many devices as it can, so notifications aren't on for this one. You can get updates by email instead."
            : `Too many devices have turned on notifications from here today, so this one isn't on yet. Try again in ${minutes(saved.retryAfterMinutes)}.`,
      };
    }
  } catch (error) {
    console.error("savePushSubscription: saving to Turso failed", error);
    return {
      ok: false,
      message:
        "We couldn't save your notification settings. Try again in a moment.",
    };
  }
  return { ok: true };
}

// Whether this device gets notifications for the page. The browser only knows
// it has a push subscription, which other pages may be using.
export async function isPushSubscribed(
  slug: string,
  endpoint: string,
): Promise<boolean> {
  const page = await requireReader(slug);
  return Push.isSaved(page.id, endpoint);
}

export async function removePushSubscription(
  slug: string,
  endpoint: string,
): Promise<{ usedByOtherPages: boolean }> {
  const page = await requireReader(slug);
  return Push.remove(page.id, endpoint);
}

const NOT_SUBSCRIBED =
  "This device isn't getting notifications for this page. Turn notifications on first.";

// Sends a test to this device, if it's saved for this page.
export async function sendTestPush(
  slug: string,
  rawEndpoint: unknown,
): Promise<PushActionResult> {
  const page = await requireReader(slug);
  const endpoint = PushSubscriptionInput.parseEndpoint(rawEndpoint);
  if (endpoint === null) return { ok: false, message: NOT_SUBSCRIBED };
  const result = await Push.sendTest(page, endpoint, await ClientIp.current());
  if (result.ok) return { ok: true };
  switch (result.reason) {
    case "not_saved":
      return { ok: false, message: NOT_SUBSCRIBED };
    case "rate_limited":
      return {
        ok: false,
        message: `That's a lot of test notifications. Try again in ${minutes(result.retryAfterMinutes)}.`,
      };
    case "send_failed":
      console.error("sendTestPush: send failed", result.detail);
      return {
        ok: false,
        message: result.gone
          ? "This device's notification subscription expired. Turn notifications off and on again."
          : "The test notification couldn't be sent. Try again in a moment.",
      };
  }
}

function minutes(count: number): string {
  return `${count} ${count === 1 ? "minute" : "minutes"}`;
}
