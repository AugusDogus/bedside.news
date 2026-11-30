"use server";

import { redirect } from "next/navigation";
import { ClientIp } from "@/lib/client-ip";
import { EmailAddress } from "@/lib/email-address";
import { Pages } from "@/lib/pages";
import { Subscribers } from "@/lib/subscribers";
import { Viewer } from "@/lib/viewer";

export type SubscribeState =
  | { status: "idle" }
  | { status: "error"; field: "email" | null; message: string; email: string }
  | { status: "confirmation_sent"; email: string }
  | { status: "already_subscribed"; email: string };

export async function subscribe(
  slug: string,
  _prev: SubscribeState,
  formData: FormData,
): Promise<SubscribeState> {
  const page = await Pages.find(slug);
  if (page === null) redirect("/");
  if (!Viewer.canRead(await Viewer.of(page))) redirect(`/${page.slug}/enter`);

  const rawEmail = String(formData.get("email") ?? "");
  const email = EmailAddress.parse(rawEmail);
  if (email === null) {
    return {
      status: "error",
      field: "email",
      message: "Enter an email address, like name@example.com.",
      email: rawEmail,
    };
  }

  const result = await Subscribers.subscribe(
    page,
    email,
    await ClientIp.current(),
  );
  switch (result.status) {
    case "confirmation_sent":
      return { status: "confirmation_sent", email };
    case "already_subscribed":
      return { status: "already_subscribed", email };
    case "rate_limited":
      return {
        status: "error",
        field: null,
        message: `Too many sign-ups for email updates have come from here or for this page, so no email was sent. Try again in ${result.retryAfterMinutes} ${result.retryAfterMinutes === 1 ? "minute" : "minutes"}, or turn on device notifications instead.`,
        email: rawEmail,
      };
    case "email_paused":
      return {
        status: "error",
        field: null,
        message:
          "Bedside News has sent as many emails as it can this month, so new email sign-ups are paused and no email was sent. Try again next month, or turn on device notifications instead.",
        email: rawEmail,
      };
    case "failed":
      console.error("subscribe: confirmation email failed", result.detail);
      return {
        status: "error",
        field: null,
        message:
          "We couldn't send the confirmation email, so you're not subscribed yet. Check the address and try again in a few minutes.",
        email: rawEmail,
      };
  }
}
