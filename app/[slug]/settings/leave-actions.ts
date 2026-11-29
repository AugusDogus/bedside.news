"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Pages } from "@/lib/pages";

export type LeaveState =
  { status: "idle" } | { status: "error"; message: string };

// Stops posting to a page. Better Auth refuses if they're its only owner.
export async function leavePage(slug: string): Promise<LeaveState> {
  const page = await Pages.find(slug);
  if (page === null) redirect("/pages");
  try {
    await auth.api.leaveOrganization({
      body: { organizationId: page.id },
      headers: await headers(),
    });
  } catch (error) {
    console.error(`leavePage: leaving page ${page.id} failed`, error);
    const code = error instanceof APIError ? error.body?.code : undefined;
    return {
      status: "error",
      message:
        code === "YOU_CANNOT_LEAVE_THE_ORGANIZATION_AS_THE_ONLY_OWNER"
          ? "You're this page's only owner, so you can't leave it. Make someone else an owner first, or delete the page."
          : "You couldn't be removed from the page, so you can still post. Try again in a moment.",
    };
  }
  redirect("/pages");
}
