import { InboundSms } from "@/lib/inbound-sms";
import { Sms } from "@/lib/sms";
import { Subscribers } from "@/lib/subscribers";

// Telnyx posts messaging events here (set as the messaging profile's webhook URL).
// Public route: authenticity comes from the Ed25519 signature, not the site password.
export async function POST(request: Request): Promise<Response> {
  const body = await Sms.verifyWebhook(await request.text(), request.headers);
  if (body === null) {
    return new Response("Invalid signature", { status: 400 });
  }

  const event = InboundSms.parse(body);
  try {
    if (event.kind === "opted_out") await Subscribers.optOut(event.phone);
    if (event.kind === "opted_in") await Subscribers.optIn(event.phone);
  } catch (error) {
    // Telnyx has already blocked or unblocked the number itself, so texts stay
    // correct; only our list is out of date. A 500 makes Telnyx retry.
    console.error(`Telnyx webhook: recording ${event.kind} failed`, error);
    return new Response("Database update failed", { status: 500 });
  }
  return new Response("OK");
}
