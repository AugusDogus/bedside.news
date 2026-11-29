"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Members } from "@/lib/members";

export type AcceptState =
  { status: "idle" } | { status: "error"; message: string };

export async function acceptInvitation(
  invitationId: string,
): Promise<AcceptState> {
  const details = await Members.invitationDetails(invitationId);
  if (details === null) {
    return {
      status: "error",
      message: "This invitation doesn't exist. Ask for a new link.",
    };
  }
  try {
    await auth.api.acceptInvitation({
      body: { invitationId },
      headers: await headers(),
    });
  } catch (error) {
    console.error(`acceptInvitation(${invitationId}) failed`, error);
    return {
      status: "error",
      message:
        error instanceof APIError && error.body?.message
          ? `${error.body.message}. Nothing changed.`
          : "The invitation couldn't be accepted, so nothing changed. Try again in a moment.",
    };
  }
  redirect(`/${details.page.slug}`);
}
