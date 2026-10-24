import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { subscribers, type Subscriber } from "@/db/schema";
import { Phone } from "@/lib/phone";
import { Sms } from "@/lib/sms";
import { SmsText } from "@/lib/sms-text";

export type SubscribeResult =
  | { status: "subscribed" }
  | { status: "already_subscribed" }
  // They texted STOP earlier. Telnyx blocks texts to them until they text START.
  | { status: "opted_out" }
  | { status: "failed"; detail: string };

async function find(phone: Phone): Promise<Subscriber | undefined> {
  const rows = await db
    .select()
    .from(subscribers)
    .where(eq(subscribers.phone, phone));
  return rows[0];
}

// Records consent and sends the confirmation text. Nothing is saved if the
// confirmation can't be sent, so the list only holds numbers we can reach.
async function subscribe(phone: Phone): Promise<SubscribeResult> {
  const existing = await find(phone);
  if (existing?.status === "active") return { status: "already_subscribed" };

  const sent = await Sms.send(phone, SmsText.confirmation);
  if (!sent.ok) {
    if (sent.reason === "opted_out") {
      await setStatus(phone, "opted_out");
      return { status: "opted_out" };
    }
    return { status: "failed", detail: sent.detail };
  }

  const now = new Date();
  await db
    .insert(subscribers)
    .values({ phone, status: "active", consentedAt: now, updatedAt: now })
    .onConflictDoUpdate({
      target: subscribers.phone,
      set: { status: "active", consentedAt: now, updatedAt: now },
    });
  return { status: "subscribed" };
}

async function setStatus(
  phone: Phone,
  status: Subscriber["status"],
): Promise<void> {
  await db
    .update(subscribers)
    .set({ status, updatedAt: new Date() })
    .where(eq(subscribers.phone, phone));
}

// Texts every active subscriber about a new post. Telnyx queues the messages
// to stay within carrier rate limits, so they can all be submitted at once.
async function notifyNewUpdate(title: string): Promise<void> {
  const active = await db
    .select({ phone: subscribers.phone })
    .from(subscribers)
    .where(eq(subscribers.status, "active"));
  const text = SmsText.newUpdate(title);

  let sent = 0;
  for (const row of active) {
    const phone = Phone.parse(row.phone);
    if (phone === null) {
      console.error(
        `notifyNewUpdate: skipped stored number ending ${row.phone.slice(-4)}: not a valid US number`,
      );
      continue;
    }
    const result = await Sms.send(phone, text);
    if (result.ok) {
      sent++;
    } else if (result.reason === "opted_out") {
      await setStatus(phone, "opted_out");
    } else {
      console.error(
        `notifyNewUpdate: text to number ending ${phone.slice(-4)} failed: ${result.detail}`,
      );
    }
  }
  console.info(`notifyNewUpdate: submitted ${sent} of ${active.length} texts`);
}

export const Subscribers = {
  subscribe,
  optOut: (phone: Phone) => setStatus(phone, "opted_out"),
  optIn: (phone: Phone) => setStatus(phone, "active"),
  notifyNewUpdate,
} as const;
