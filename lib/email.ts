import "server-only";
import { sendEmail, sendEmailBatch } from "@nightmail/sdk";
import { createClient, type Client } from "@nightmail/sdk/client";
import { db } from "@/db";
import { BRAND } from "@/lib/brand";
import { EmailBudget, type EmailKind } from "@/lib/email-budget";

// Sends email through Nightmail (nightmail.dev). Optional: until
// NIGHTMAIL_API_KEY and EMAIL_FROM are set, features that need email
// (sign-in links, invitation emails, email updates) stay hidden and
// invitations are shared as links instead. EMAIL_FROM is an address on a
// domain verified in the Nightmail workspace, e.g. hello@bedside.news.
//
// Everything is sent as transactional mail: people ask for each email
// (sign-in links, confirmations, updates they subscribed to). Update emails
// carry our own one-click unsubscribe link as List-Unsubscribe headers.
//
// Every email is counted against the monthly budget (lib/email-budget.ts)
// first. Over budget, it isn't sent and the result says so.

type EmailConfig =
  { enabled: true; client: Client; from: string } | { enabled: false };

export type { EmailKind };

export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  // HTTPS URL that unsubscribes the recipient on POST (RFC 8058).
  unsubscribeUrl?: string;
};

export type SendEmailResult =
  | { ok: true }
  | {
      ok: false;
      reason: "not_configured" | "over_budget" | "failed";
      detail: string;
    };

// Nightmail takes at most 100 messages per batch request.
const BATCH_SIZE = 100;

function readConfig(): EmailConfig {
  const apiKey = process.env.NIGHTMAIL_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return { enabled: false };
  const client = createClient({
    baseUrl: "https://nightmail.dev",
    auth: (scheme) => (scheme.scheme === "bearer" ? apiKey : undefined),
  });
  return { enabled: true, client, from };
}

const config = readConfig();

const notConfigured = {
  ok: false,
  reason: "not_configured",
  detail:
    "Email is turned off because NIGHTMAIL_API_KEY or EMAIL_FROM isn't set.",
} as const satisfies SendEmailResult;

function body(from: string, message: EmailMessage) {
  return {
    from,
    fromName: BRAND,
    to: [message.to],
    subject: message.subject,
    text: message.text,
    kind: "transactional" as const,
    ...(message.unsubscribeUrl
      ? { unsubscribe: { url: message.unsubscribeUrl } }
      : {}),
  };
}

type ApiError = {
  error: { code: string; message: string; requestId: string };
};

function isApiError(error: unknown): error is ApiError {
  if (typeof error !== "object" || error === null || !("error" in error))
    return false;
  const inner = error.error;
  return (
    typeof inner === "object" &&
    inner !== null &&
    "code" in inner &&
    "message" in inner &&
    "requestId" in inner
  );
}

function describeError(error: unknown, status: number | undefined): string {
  const detail = isApiError(error)
    ? `${error.error.code}: ${error.error.message} (request ${error.error.requestId})`
    : JSON.stringify(error);
  return `Nightmail answered ${status ?? "with an error"}: ${detail}`;
}

function unreachable(error: unknown): SendEmailResult {
  return {
    ok: false,
    reason: "failed",
    detail: `Couldn't reach Nightmail: ${error instanceof Error ? error.message : String(error)}`,
  };
}

// Counts `count` emails of `kind`, or explains why they can't be sent.
async function reserve(
  kind: EmailKind,
  count: number,
): Promise<{ ok: true } | { ok: false; detail: string }> {
  const budget = await EmailBudget.reserve(db, kind, count);
  if (budget.ok) return budget;
  const detail = `Skipped ${count} ${kind} email(s): ${budget.monthlyCount} emails were already sent this month, and ${kind} emails stop at ${budget.limit} (lib/email-budget.ts).`;
  console.warn(`Email: ${detail}`);
  return { ok: false, detail };
}

async function deliver(message: EmailMessage): Promise<SendEmailResult> {
  if (!config.enabled) return notConfigured;
  try {
    const { error, response } = await sendEmail({
      client: config.client,
      body: body(config.from, message),
    });
    if (!error) return { ok: true };
    return {
      ok: false,
      reason: "failed",
      detail: describeError(error, response?.status),
    };
  } catch (error) {
    return unreachable(error);
  }
}

async function send(
  kind: EmailKind,
  message: EmailMessage,
): Promise<SendEmailResult> {
  if (!config.enabled) return notConfigured;
  const reserved = await reserve(kind, 1);
  if (!reserved.ok) {
    return { ok: false, reason: "over_budget", detail: reserved.detail };
  }
  const result = await deliver(message);
  if (!result.ok) await EmailBudget.release(db, kind, 1);
  return result;
}

// Sends many messages, 100 per request. Nightmail refuses a whole batch when
// one message in it can't be sent, so a refused batch is retried one message
// at a time: one bad address doesn't stop everyone else's email.
// Returns how many were accepted and why the rest failed. Over budget, none
// are sent.
async function sendMany(
  kind: EmailKind,
  messages: EmailMessage[],
): Promise<{ sent: number; failures: string[] }> {
  if (!config.enabled) {
    return {
      sent: 0,
      failures: messages.length > 0 ? [notConfigured.detail] : [],
    };
  }
  const reserved = await reserve(kind, messages.length);
  if (!reserved.ok) return { sent: 0, failures: [reserved.detail] };
  const result = await deliverMany(config, messages);
  await EmailBudget.release(db, kind, messages.length - result.sent);
  return result;
}

async function deliverMany(
  config: Extract<EmailConfig, { enabled: true }>,
  messages: EmailMessage[],
): Promise<{ sent: number; failures: string[] }> {
  let sent = 0;
  const failures: string[] = [];
  for (let i = 0; i < messages.length; i += BATCH_SIZE) {
    const chunk = messages.slice(i, i + BATCH_SIZE);
    let batchOk = false;
    try {
      const { error } = await sendEmailBatch({
        client: config.client,
        body: { emails: chunk.map((m) => body(config.from, m)) },
      });
      batchOk = !error;
    } catch {
      batchOk = false;
    }
    if (batchOk) {
      sent += chunk.length;
      continue;
    }
    for (const message of chunk) {
      const result = await deliver(message);
      if (result.ok) sent++;
      else failures.push(result.detail);
    }
  }
  return { sent, failures };
}

// Whether emails of `kind` are paused for the rest of the month.
async function isPaused(kind: EmailKind): Promise<boolean> {
  return config.enabled && !(await EmailBudget.allows(db, kind));
}

export const Email = {
  isEnabled: (): boolean => config.enabled,
  isPaused,
  send,
  sendMany,
} as const;
