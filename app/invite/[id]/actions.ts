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
    if (
      error instanceof APIError &&
      error.body?.code ===
        "EMAIL_VERIFICATION_REQUIRED_BEFORE_ACCEPTING_OR_REJECTING_INVITATION"
    ) {
      return {
        status: "error",
        message: `Confirm that ${details.email} is yours first: reload this page and use "Email me a sign-in link". Nothing changed.`,
      };
    }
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
