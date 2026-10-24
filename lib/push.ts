import "server-only";
import { eq } from "drizzle-orm";
import webpush, { WebPushError } from "web-push";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import type { PushSubscriptionInput } from "@/lib/push-subscription";

// Shape of every push payload. public/sw.js reads these fields.
type PushPayload = { title: string; body: string; url: string };

const TITLE = "John's Health Updates";

// Push is optional: until both VAPID keys are set, the notifications UI stays hidden.
function readConfig():
  { enabled: true; publicKey: string } | { enabled: false } {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return { enabled: false };
  // Push services contact this address if something goes wrong with our sends.
  webpush.setVapidDetails("https://bedside.news", publicKey, privateKey);
  return { enabled: true, publicKey };
}

const config = readConfig();

async function save(subscription: PushSubscriptionInput): Promise<void> {
  const { endpoint, keys } = subscription;
  await db
    .insert(pushSubscriptions)
    .values({ endpoint, ...keys, createdAt: new Date() })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: keys });
}

async function remove(endpoint: string): Promise<void> {
  await db
    .delete(pushSubscriptions)
    .where(eq(pushSubscriptions.endpoint, endpoint));
}

type SendResult = { ok: true } | { ok: false; gone: boolean; detail: string };

async function sendTo(
  subscription: PushSubscriptionInput,
  payload: PushPayload,
): Promise<SendResult> {
  try {
    // urgency high so phones in low-power mode still show it promptly.
    await webpush.sendNotification(subscription, JSON.stringify(payload), {
      TTL: 60 * 60 * 24,
      urgency: "high",
    });
    return { ok: true };
  } catch (error) {
    // 404/410: the browser unsubscribed or the subscription expired.
    const gone =
      error instanceof WebPushError &&
      (error.statusCode === 404 || error.statusCode === 410);
    const detail =
      error instanceof WebPushError
        ? `${error.statusCode} ${error.body}`
        : error instanceof Error
          ? error.message
          : String(error);
    return { ok: false, gone, detail };
  }
}

// Sends to one device, removing it if the push service says it no longer exists.
async function sendAndPrune(
  subscription: PushSubscriptionInput,
  payload: PushPayload,
): Promise<SendResult> {
  const result = await sendTo(subscription, payload);
  if (!result.ok && result.gone) await remove(subscription.endpoint);
  return result;
}

async function notifyNewUpdate(postTitle: string): Promise<void> {
  const rows = await db.select().from(pushSubscriptions);
  const payload: PushPayload = {
    title: TITLE,
    body: postTitle.trim(),
    url: "/",
  };
  const results = await Promise.all(
    rows.map((row) =>
      sendAndPrune(
        {
          endpoint: row.endpoint,
          keys: { p256dh: row.p256dh, auth: row.auth },
        },
        payload,
      ),
    ),
  );
  const failures = results.filter(
    (r): r is Extract<SendResult, { ok: false }> => !r.ok,
  );
  for (const f of failures.filter((f) => !f.gone)) {
    console.error(`Push notifyNewUpdate: send failed: ${f.detail}`);
  }
  console.info(
    `Push notifyNewUpdate: delivered to ${results.length - failures.length} of ${results.length} devices (${failures.filter((f) => f.gone).length} expired and removed)`,
  );
}

function sendTest(subscription: PushSubscriptionInput): Promise<SendResult> {
  return sendAndPrune(subscription, {
    title: TITLE,
    body: "Notifications are working. You'll get one like this when there's a new update.",
    url: "/",
  });
}

export const Push = {
  isEnabled: (): boolean => config.enabled,
  publicKey: (): string | null => (config.enabled ? config.publicKey : null),
  save,
  remove,
  sendTest,
  notifyNewUpdate,
} as const;
