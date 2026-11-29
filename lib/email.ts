import "server-only";

// Sends email through Resend's HTTP API. Optional: until RESEND_API_KEY and
// EMAIL_FROM are set, features that need email (sign-in links, invitation
// emails) stay hidden and invitations are shared as links instead.

type EmailConfig =
  { enabled: true; apiKey: string; from: string } | { enabled: false };

export type EmailMessage = { to: string; subject: string; text: string };

export type SendEmailResult =
  | { ok: true }
  | { ok: false; reason: "not_configured" | "failed"; detail: string };

function readConfig(): EmailConfig {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  return apiKey && from ? { enabled: true, apiKey, from } : { enabled: false };
}

const config = readConfig();

async function send(message: EmailMessage): Promise<SendEmailResult> {
  if (!config.enabled) {
    return {
      ok: false,
      reason: "not_configured",
      detail:
        "Email is turned off because RESEND_API_KEY or EMAIL_FROM isn't set.",
    };
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: config.from, ...message }),
    });
    if (response.ok) return { ok: true };
    return {
      ok: false,
      reason: "failed",
      detail: `Resend answered ${response.status}: ${await response.text()}`,
    };
  } catch (error) {
    return {
      ok: false,
      reason: "failed",
      detail: `Couldn't reach Resend: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

export const Email = {
  isEnabled: (): boolean => config.enabled,
  send,
} as const;
