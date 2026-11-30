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

// The push services browsers use: Chrome, Edge, Opera and Samsung Internet
// (FCM), Firefox (Mozilla autopush), Safari (Apple) and older Edge (WNS).
// Subscriptions anywhere else are refused, so the server only ever sends
// requests to these hosts.
const PUSH_HOSTS = ["fcm.googleapis.com", "web.push.apple.com"];
const PUSH_HOST_SUFFIXES = [
  ".push.services.mozilla.com",
  ".notify.windows.com",
];

function isPushService(url: URL): boolean {
  if (url.protocol !== "https:" || url.port !== "") return false;
  if (url.username !== "" || url.password !== "") return false;
  const host = url.hostname;
  return (
    PUSH_HOSTS.includes(host) ||
    PUSH_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))
  );
}

// The endpoint a client names (to look up its saved subscription), or null.
function parseEndpoint(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 1024) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  return isPushService(url) ? value : null;
}

function parse(value: unknown): PushSubscriptionInput | null {
  if (!isRecord(value) || typeof value.endpoint !== "string") return null;
  const keys = value.keys;
  if (!isRecord(keys)) return null;
  const { p256dh, auth } = keys;
  if (typeof p256dh !== "string" || typeof auth !== "string") return null;
  if (!BASE64URL.test(p256dh) || !BASE64URL.test(auth)) return null;

  // Only known push services, so the server can't be made to send requests
  // to arbitrary URLs.
  const endpoint = parseEndpoint(value.endpoint);
  if (endpoint === null) return null;

  return { endpoint, keys: { p256dh, auth } };
}

export const PushSubscriptionInput = { parse, parseEndpoint } as const;
