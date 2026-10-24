// A browser's push subscription, as sent from the client after
// PushManager.subscribe(). Parsed at the boundary because it comes from the client.
export type PushSubscriptionInput = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

const BASE64URL = /^[A-Za-z0-9_-]+={0,2}$/;

function parse(value: unknown): PushSubscriptionInput | null {
  if (!isRecord(value) || typeof value.endpoint !== "string") return null;
  const keys = value.keys;
  if (!isRecord(keys)) return null;
  const { p256dh, auth } = keys;
  if (typeof p256dh !== "string" || typeof auth !== "string") return null;
  if (!BASE64URL.test(p256dh) || !BASE64URL.test(auth)) return null;

  // Push services are always HTTPS. Rejecting anything else stops the server
  // from being used to make requests to arbitrary URLs.
  let url: URL;
  try {
    url = new URL(value.endpoint);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || value.endpoint.length > 1024) return null;

  return { endpoint: value.endpoint, keys: { p256dh, auth } };
}

export const PushSubscriptionInput = { parse } as const;
