"use server";

import { redirect } from "next/navigation";
import { Push } from "@/lib/push";
import { PushSubscriptionInput } from "@/lib/push-subscription";
import { currentRole } from "@/lib/session";

export type PushActionResult = { ok: true } | { ok: false; message: string };

async function requireSignedIn(): Promise<void> {
  if ((await currentRole()) === null) redirect("/enter");
}

export async function savePushSubscription(
  subscription: unknown,
): Promise<PushActionResult> {
  await requireSignedIn();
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
    await Push.save(parsed);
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

export async function removePushSubscription(endpoint: string): Promise<void> {
  await requireSignedIn();
  await Push.remove(endpoint);
}

export async function sendTestPush(
  subscription: unknown,
): Promise<PushActionResult> {
  await requireSignedIn();
  const parsed = PushSubscriptionInput.parse(subscription);
  if (parsed === null) {
    return {
      ok: false,
      message: "This device isn't subscribed. Turn notifications on first.",
    };
  }
  const result = await Push.sendTest(parsed);
  if (result.ok) return { ok: true };
  console.error("sendTestPush: send failed", result.detail);
  return {
    ok: false,
    message: result.gone
      ? "This device's notification subscription expired. Turn notifications off and on again."
      : "The test notification couldn't be sent. Try again in a moment.",
  };
}
