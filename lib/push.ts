import "server-only";
import { and, eq } from "drizzle-orm";
import webpush, { WebPushError } from "web-push";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import type { PushSubscriptionInput } from "@/lib/push-subscription";

// Shape of every push payload. public/sw.js reads these fields.
type PushPayload = { title: string; body: string; url: string; icon: string };

// The page a notification is about.
type PushPage = { id: string; slug: string; title: string };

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

async function save(
  pageId: string,
  subscription: PushSubscriptionInput,
): Promise<void> {
  const { endpoint, keys } = subscription;
  await db
    .insert(pushSubscriptions)
    .values({ endpoint, pageId, ...keys, createdAt: new Date() })
    .onConflictDoUpdate({
      target: [pushSubscriptions.endpoint, pushSubscriptions.pageId],
      set: keys,
    });
}

const onPage = (pageId: string, endpoint: string) =>
  and(
    eq(pushSubscriptions.pageId, pageId),
    eq(pushSubscriptions.endpoint, endpoint),
  );

async function isSaved(pageId: string, endpoint: string): Promise<boolean> {
  const rows = await db
    .select({ endpoint: pushSubscriptions.endpoint })
    .from(pushSubscriptions)
    .where(onPage(pageId, endpoint));
  return rows.length > 0;
}

// Stops this page's notifications on the device. Returns whether other pages
// still notify it, in which case the browser should stay subscribed.
async function remove(
  pageId: string,
  endpoint: string,
): Promise<{ usedByOtherPages: boolean }> {
  await db.delete(pushSubscriptions).where(onPage(pageId, endpoint));
  const others = await db
    .select({ pageId: pushSubscriptions.pageId })
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.endpoint, endpoint))
    .limit(1);
  return { usedByOtherPages: others.length > 0 };
}

// The push service says the device is gone, so no page can reach it.
async function removeEverywhere(endpoint: string): Promise<void> {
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
  if (!result.ok && result.gone) await removeEverywhere(subscription.endpoint);
  return result;
}

async function notifyNewUpdate(
  page: PushPage,
  postTitle: string,
): Promise<void> {
  const rows = await db
    .select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.pageId, page.id));
  const payload: PushPayload = {
    title: page.title,
    body: postTitle.trim(),
    url: `/${page.slug}`,
    icon: `/${page.slug}/app-icon/192`,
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
    console.error(
      `Push notifyNewUpdate(${page.slug}): send failed: ${f.detail}`,
    );
  }
  console.info(
    `Push notifyNewUpdate(${page.slug}): delivered to ${results.length - failures.length} of ${results.length} devices (${failures.filter((f) => f.gone).length} expired and removed)`,
  );
}

function sendTest(
  page: PushPage,
  subscription: PushSubscriptionInput,
): Promise<SendResult> {
  return sendAndPrune(subscription, {
    title: page.title,
    body: "Notifications are working. You'll get one like this when there's a new update.",
    url: `/${page.slug}`,
    icon: `/${page.slug}/app-icon/192`,
  });
}

export const Push = {
  isEnabled: (): boolean => config.enabled,
  publicKey: (): string | null => (config.enabled ? config.publicKey : null),
  save,
  isSaved,
  remove,
  sendTest,
  notifyNewUpdate,
} as const;
