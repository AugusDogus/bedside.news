"use server";

import { APIError } from "better-auth/api";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { Account } from "@/lib/account";
import { auth } from "@/lib/auth";
import { Invitations, type InvitationEmailResult } from "@/lib/invitations";
import { Pages, type Page } from "@/lib/pages";
import { SiteUrl } from "@/lib/site-url";
import { Viewer } from "@/lib/viewer";

// Inviting and removing the people who post to a page. Better Auth's
// organization endpoints do the work and enforce who may do what; these
// actions find the page and turn its errors into plain messages.

export type InviteState =
  | { status: "idle" }
  | { status: "error"; message: string; email: string }
  | {
      status: "invited";
      email: string;
      link: string;
      emailed: InvitationEmailResult["status"];
    };

export type MemberActionResult = { ok: true } | { ok: false; message: string };

async function managedPage(
  slug: string,
): Promise<{ ok: true; page: Page } | { ok: false; message: string }> {
  const page = await Pages.find(slug);
  if (page === null) {
    return {
      ok: false,
      message: "This page no longer exists. Reload to check the address.",
    };
  }
  if (!Viewer.canManage(await Viewer.of(page))) {
    return {
      ok: false,
      message:
        "Only the page's owners and admins can manage who posts, so nothing changed.",
    };
  }
  return { ok: true, page };
}

function explain(error: unknown, fallback: string): string {
  if (!(error instanceof APIError)) return fallback;
  switch (error.body?.code) {
    case "USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION":
      return "That person can already post on this page.";
    case "YOU_CANNOT_LEAVE_THE_ORGANIZATION_AS_THE_ONLY_OWNER":
    case "YOU_CANNOT_LEAVE_THE_ORGANIZATION_WITHOUT_AN_OWNER":
      return "A page needs at least one owner, so this person can't be removed.";
    default:
      return error.body?.message ?? fallback;
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function invite(
  slug: string,
  _prev: InviteState,
  formData: FormData,
): Promise<InviteState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const role = formData.get("admin") === "on" ? "admin" : "member";
  const allowed = await managedPage(slug);
  if (!allowed.ok) return { status: "error", message: allowed.message, email };
  if (!EMAIL_PATTERN.test(email)) {
    return {
      status: "error",
      message:
        "Enter the email address they'll sign in with, like name@example.com.",
      email,
    };
  }

  const inviter = await Account.current();
  if (inviter === null) {
    return {
      status: "error",
      message:
        "You've been signed out, so no one was invited. Sign in again and retry.",
      email,
    };
  }

  let invitationId: string;
  try {
    const invitation = await auth.api.createInvitation({
      body: { email, role, organizationId: allowed.page.id, resend: true },
      headers: await headers(),
    });
    invitationId = invitation.id;
  } catch (error) {
    console.error(`invite: inviting to page ${allowed.page.id} failed`, error);
    return {
      status: "error",
      message: explain(
        error,
        "The invitation couldn't be created, so nothing was sent. Try again in a moment.",
      ),
      email,
    };
  }
  revalidatePath(`/${allowed.page.slug}/settings`);
  const link = SiteUrl.absolute(`/invite/${invitationId}`);
  const emailed = await Invitations.send({
    invitationId,
    to: email,
    link,
    inviter: { id: inviter.id, name: inviter.name },
    pageName: allowed.page.name,
  });
  return { status: "invited", email, link, emailed: emailed.status };
}

export async function cancelInvitation(
  slug: string,
  invitationId: string,
): Promise<MemberActionResult> {
  const allowed = await managedPage(slug);
  if (!allowed.ok) return allowed;
  try {
    await auth.api.cancelInvitation({
      body: { invitationId },
      headers: await headers(),
    });
  } catch (error) {
    console.error(`cancelInvitation(${invitationId}) failed`, error);
    return {
      ok: false,
      message: explain(
        error,
        "The invitation couldn't be canceled, so its link still works. Try again in a moment.",
      ),
    };
  }
  revalidatePath(`/${allowed.page.slug}/settings`);
  return { ok: true };
}

export async function removeMember(
  slug: string,
  memberId: string,
): Promise<MemberActionResult> {
  const allowed = await managedPage(slug);
  if (!allowed.ok) return allowed;
  try {
    await auth.api.removeMember({
      body: { memberIdOrEmail: memberId, organizationId: allowed.page.id },
      headers: await headers(),
    });
  } catch (error) {
    console.error(`removeMember(${memberId}) failed`, error);
    return {
      ok: false,
      message: explain(
        error,
        "They couldn't be removed, so they can still post. Try again in a moment.",
      ),
    };
  }
  revalidatePath(`/${allowed.page.slug}/settings`);
  return { ok: true };
}
