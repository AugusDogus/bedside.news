import "server-only";
import { and, count, eq } from "drizzle-orm";
import webpush, { WebPushError } from "web-push";
import { db } from "@/db";
import { pushSubscriptions, type PushSubscriptionRow } from "@/db/schema";
import { BoundedMap } from "@/lib/bounded-map";
import { PushSubscriptionInput } from "@/lib/push-subscription";
import { RateCounter, type RateRule } from "@/lib/rate-counter";

// Limits that keep one page, or one visitor, from filling the table or
// making the server send floods of requests.
export const PUSH_LIMITS = {
  // Devices one page can notify.
  perPage: 500,
  // New device sign-ups from one address a day, across pages.
  savesPerIp: { limit: 20, windowMs: 24 * 60 * 60 * 1000 },
  // Test notifications from one address an hour.
  testsPerIp: { limit: 10, windowMs: 60 * 60 * 1000 },
  // Sends in flight at once when notifying a page's devices.
  concurrency: 10,
  // Socket timeout for one send, in milliseconds.
  timeoutMs: 10_000,
} as const satisfies Record<string, number | RateRule>;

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

export type SaveResult =
  | { ok: true }
  | { ok: false; reason: "page_full" }
  | { ok: false; reason: "rate_limited"; retryAfterMinutes: number };

// Saves the device for the page. A device already saved just gets its keys
// refreshed; a new one counts toward the limits.
async function save(
  pageId: string,
  subscription: PushSubscriptionInput,
  clientIp: string,
): Promise<SaveResult> {
  const { endpoint, keys } = subscription;
  if (!(await isSaved(pageId, endpoint))) {
    const allowed = await RateCounter.hit(
      db,
      `push-save-ip:${clientIp}`,
      PUSH_LIMITS.savesPerIp,
    );
    if (!allowed.ok) {
      return {
        ok: false,
        reason: "rate_limited",
        retryAfterMinutes: allowed.retryAfterMinutes,
      };
    }
    const [saved] = await db
      .select({ count: count() })
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.pageId, pageId));
    if ((saved?.count ?? 0) >= PUSH_LIMITS.perPage) {
      console.warn(
        `Push.save: page ${pageId} already has ${PUSH_LIMITS.perPage} devices, so a new one was refused.`,
      );
      return { ok: false, reason: "page_full" };
    }
  }
  await db
    .insert(pushSubscriptions)
    .values({ endpoint, pageId, ...keys, createdAt: new Date() })
    .onConflictDoUpdate({
      target: [pushSubscriptions.endpoint, pushSubscriptions.pageId],
      set: keys,
    });
  return { ok: true };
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

type SendResult =
  | { ok: true }
  | { ok: false; reason: "send_failed"; gone: boolean; detail: string };

async function sendTo(
  subscription: PushSubscriptionInput,
  payload: PushPayload,
): Promise<SendResult> {
  try {
    // urgency high so phones in low-power mode still show it promptly.
    await webpush.sendNotification(subscription, JSON.stringify(payload), {
      TTL: 60 * 60 * 24,
      urgency: "high",
      timeout: PUSH_LIMITS.timeoutMs,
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
    return { ok: false, reason: "send_failed", gone, detail };
  }
}

function toSubscription(row: PushSubscriptionRow): PushSubscriptionInput {
  return {
    endpoint: row.endpoint,
    keys: { p256dh: row.p256dh, auth: row.auth },
  };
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
  // Rows saved before the push-service allowlist may point anywhere.
  const known = rows.filter(
    (row) => PushSubscriptionInput.parseEndpoint(row.endpoint) !== null,
  );
  if (known.length < rows.length) {
    console.warn(
      `Push notifyNewUpdate(${page.slug}): skipped ${rows.length - known.length} devices on unknown push services`,
    );
  }
  const results = await BoundedMap.run(known, PUSH_LIMITS.concurrency, (row) =>
    sendAndPrune(toSubscription(row), payload),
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

export type TestResult =
  | SendResult
  | { ok: false; reason: "not_saved" }
  | { ok: false; reason: "rate_limited"; retryAfterMinutes: number };

// Sends a test to a device already saved for this page, found by its
// endpoint, using the keys saved with it.
async function sendTest(
  page: PushPage,
  endpoint: string,
  clientIp: string,
): Promise<TestResult> {
  const allowed = await RateCounter.hit(
    db,
    `push-test-ip:${clientIp}`,
    PUSH_LIMITS.testsPerIp,
  );
  if (!allowed.ok) {
    return {
      ok: false,
      reason: "rate_limited",
      retryAfterMinutes: allowed.retryAfterMinutes,
    };
  }
  const [row] = await db
    .select()
    .from(pushSubscriptions)
    .where(onPage(page.id, endpoint));
  if (!row) return { ok: false, reason: "not_saved" };
  return sendAndPrune(toSubscription(row), {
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
