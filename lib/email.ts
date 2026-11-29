import "server-only";
import { sendEmail } from "@nightmail/sdk";
import { createClient, type Client } from "@nightmail/sdk/client";

// Sends email through Nightmail (nightmail.dev). Optional: until
// NIGHTMAIL_API_KEY and EMAIL_FROM are set, features that need email
// (sign-in links, invitation emails) stay hidden and invitations are shared
// as links instead. EMAIL_FROM is an address on a domain verified in the
// Nightmail workspace, e.g. hello@bedside.news.

const FROM_NAME = "Bedside News";

type EmailConfig =
  { enabled: true; client: Client; from: string } | { enabled: false };

export type EmailMessage = { to: string; subject: string; text: string };

export type SendEmailResult =
  | { ok: true }
  | { ok: false; reason: "not_configured" | "failed"; detail: string };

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

async function send(message: EmailMessage): Promise<SendEmailResult> {
  if (!config.enabled) {
    return {
      ok: false,
      reason: "not_configured",
      detail:
        "Email is turned off because NIGHTMAIL_API_KEY or EMAIL_FROM isn't set.",
    };
  }
  try {
    const { error, response } = await sendEmail({
      client: config.client,
      body: {
        from: config.from,
        fromName: FROM_NAME,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        kind: "transactional",
      },
    });
    if (!error) return { ok: true };
    const detail =
      typeof error === "object" && error !== null && "error" in error
        ? `${error.error.code}: ${error.error.message} (request ${error.error.requestId})`
        : JSON.stringify(error);
    return {
      ok: false,
      reason: "failed",
      detail: `Nightmail answered ${response?.status ?? "with an error"}: ${detail}`,
    };
  } catch (error) {
    return {
      ok: false,
      reason: "failed",
      detail: `Couldn't reach Nightmail: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

export const Email = {
  isEnabled: (): boolean => config.enabled,
  send,
} as const;
