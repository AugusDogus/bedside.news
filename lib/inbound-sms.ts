import { Phone } from "@/lib/phone";

// What we care about from a Telnyx webhook. Telnyx itself blocks or unblocks the
// number and sends the auto-reply; we only mirror opt-outs in our database.
export type InboundSms =
  | { kind: "opted_out"; phone: Phone }
  | { kind: "opted_in"; phone: Phone }
  | { kind: "ignored" };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// Parses a verified webhook body. Telnyx sets payload.autoresponse_type to
// "STOP" or "START" when an inbound text matches an opt-out or opt-in keyword.
function parse(body: unknown): InboundSms {
  const data = isRecord(body) ? body.data : undefined;
  if (!isRecord(data) || data.event_type !== "message.received") {
    return { kind: "ignored" };
  }
  const payload = data.payload;
  if (!isRecord(payload) || !isRecord(payload.from)) return { kind: "ignored" };

  const from = payload.from.phone_number;
  const phone = typeof from === "string" ? Phone.parse(from) : null;
  if (phone === null) return { kind: "ignored" };

  switch (payload.autoresponse_type) {
    case "STOP":
      return { kind: "opted_out", phone };
    case "START":
      return { kind: "opted_in", phone };
    default:
      return { kind: "ignored" };
  }
}

export const InboundSms = { parse } as const;
