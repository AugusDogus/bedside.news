"use server";

import { redirect } from "next/navigation";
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
      "savePushSubscription: browser sent an unrecognized subscription",
    );
    return {
      ok: false,
      message:
        "Your browser sent something unexpected, so notifications aren't on yet. Try again, or try a different browser.",
    };
  }
  try {
    await Push.save(page.id, parsed);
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

export async function sendTestPush(
  slug: string,
  subscription: unknown,
): Promise<PushActionResult> {
  const page = await requireReader(slug);
  const parsed = PushSubscriptionInput.parse(subscription);
  if (parsed === null) {
    return {
      ok: false,
      message: "This device isn't subscribed. Turn notifications on first.",
    };
  }
  const result = await Push.sendTest(page, parsed);
  if (result.ok) return { ok: true };
  console.error("sendTestPush: send failed", result.detail);
  return {
    ok: false,
    message: result.gone
      ? "This device's notification subscription expired. Turn notifications off and on again."
      : "The test notification couldn't be sent. Try again in a moment.",
  };
}
