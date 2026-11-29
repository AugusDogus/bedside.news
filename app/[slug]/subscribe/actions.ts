"use server";

import { redirect } from "next/navigation";
import { Pages } from "@/lib/pages";
import { Phone } from "@/lib/phone";
import { Viewer } from "@/lib/viewer";
import { Sms } from "@/lib/sms";
import { Subscribers } from "@/lib/subscribers";

export type SubscribeState =
  | { status: "idle" }
  | {
      status: "error";
      field: "phone" | "consent" | null;
      message: string;
      phone: string;
    }
  | { status: "subscribed"; phone: string };

export async function subscribe(
  slug: string,
  _prev: SubscribeState,
  formData: FormData,
): Promise<SubscribeState> {
  const page = await Pages.find(slug);
  if (page === null) redirect("/");
  if (!Viewer.canRead(await Viewer.of(page))) redirect(`/${page.slug}/enter`);

  const rawPhone = String(formData.get("phone") ?? "");
  const phone = Phone.parse(rawPhone);
  if (phone === null) {
    return {
      status: "error",
      field: "phone",
      message: "Enter a 10-digit US mobile number, like (850) 555-0123.",
      phone: rawPhone,
    };
  }
  if (formData.get("consent") !== "on") {
    return {
      status: "error",
      field: "consent",
      message: "Check the box to agree to receive texts, then try again.",
      phone: rawPhone,
    };
  }

  const result = await Subscribers.subscribe(page, phone);
  switch (result.status) {
    case "subscribed":
    case "already_subscribed":
      return { status: "subscribed", phone: Phone.format(phone) };
    case "opted_out": {
      const from = Sms.fromNumber();
      return {
        status: "error",
        field: null,
        message: `This number texted STOP earlier, so texts to it are blocked. Text START to ${from ? Phone.format(from) : "the updates number"} to turn them back on.`,
        phone: rawPhone,
      };
    }
    case "failed":
      console.error("subscribe: confirmation text failed", result.detail);
      return {
        status: "error",
        field: null,
        message:
          "We couldn't send the confirmation text, so you're not subscribed yet. Check the number and try again in a few minutes.",
        phone: rawPhone,
      };
  }
}
