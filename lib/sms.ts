import "server-only";
import Telnyx from "telnyx";
import { Phone } from "@/lib/phone";

// Texting is optional: until every Telnyx variable is set, the site works
// normally and the texting UI stays hidden.
type SmsConfig =
  | { enabled: false; missing: string[] }
  | { enabled: true; client: Telnyx; from: Phone };

export type SendResult =
  | { ok: true }
  // The person texted STOP, so Telnyx refuses to message them.
  | { ok: false; reason: "opted_out" }
  | { ok: false; reason: "failed"; detail: string };

const REQUIRED = [
  "TELNYX_API_KEY",
  "TELNYX_PUBLIC_KEY",
  "TELNYX_FROM_NUMBER",
] as const;

function readConfig(): SmsConfig {
  const missing: string[] = REQUIRED.filter((name) => !process.env[name]);
  const apiKey = process.env.TELNYX_API_KEY;
  const publicKey = process.env.TELNYX_PUBLIC_KEY;
  const from = Phone.parse(process.env.TELNYX_FROM_NUMBER ?? "");
  if (!apiKey || !publicKey || from === null) {
    if (process.env.TELNYX_FROM_NUMBER && from === null) {
      missing.push("TELNYX_FROM_NUMBER (not a valid US number)");
    }
    return { enabled: false, missing };
  }
  return { enabled: true, client: new Telnyx({ apiKey, publicKey }), from };
}

const config = readConfig();

function isEnabled(): boolean {
  return config.enabled;
}

// Telnyx reuses code 40300 for other failures, so match the STOP-block title too.
function isOptedOutError(error: unknown): boolean {
  if (!(error instanceof Telnyx.APIError)) return false;
  const body = JSON.stringify(error.error ?? "");
  return body.includes("40300") && body.includes("STOP");
}

async function send(to: Phone, text: string): Promise<SendResult> {
  if (!config.enabled) {
    return {
      ok: false,
      reason: "failed",
      detail: `Texting is not configured. Missing: ${config.missing.join(", ")}`,
    };
  }
  try {
    await config.client.messages.send({ from: config.from, to, text });
    return { ok: true };
  } catch (error) {
    if (isOptedOutError(error)) return { ok: false, reason: "opted_out" };
    return {
      ok: false,
      reason: "failed",
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

// Verifies the Ed25519 signature (and 5-minute timestamp window) on a Telnyx
// webhook, then returns the parsed JSON body. Returns null if verification fails.
async function verifyWebhook(
  rawBody: string,
  headers: Headers,
): Promise<unknown | null> {
  if (!config.enabled) return null;
  try {
    await config.client.webhooks.unwrap(rawBody, {
      headers: Object.fromEntries(headers),
    });
    return JSON.parse(rawBody);
  } catch (error) {
    console.warn(
      "Telnyx webhook rejected: signature verification failed",
      error,
    );
    return null;
  }
}

export const Sms = {
  isEnabled,
  fromNumber: (): Phone | null => (config.enabled ? config.from : null),
  send,
  verifyWebhook,
} as const;
