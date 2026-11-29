import "server-only";
import { and, asc, eq, gt } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { invitation, member, organization, pages, user } from "@/db/schema";
import { PageRole } from "@/lib/page-role";
import { Slug } from "@/lib/slug";

// The people who can post to a page, and invitations not yet accepted.
// Better Auth's organization plugin writes these; this module only reads them
// for display. Changes go through auth.api so its permission checks apply.

export type MemberRow = {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: PageRole;
};

export type PendingInvitation = {
  id: string;
  email: string;
  role: PageRole;
  expiresAt: Date;
};

// What the invitation page shows before someone accepts.
export type InvitationDetails = {
  id: string;
  email: string;
  status: "pending" | "accepted" | "rejected" | "canceled" | "expired";
  page: { slug: Slug; name: string; title: string };
  inviterName: string;
};

async function list(pageId: string): Promise<MemberRow[]> {
  const rows = await db
    .select({
      id: member.id,
      userId: member.userId,
      name: user.name,
      email: user.email,
      role: member.role,
    })
    .from(member)
    .innerJoin(user, eq(user.id, member.userId))
    .where(eq(member.organizationId, pageId))
    .orderBy(asc(member.createdAt));
  return rows.map((row) => ({ ...row, role: PageRole.parse(row.role) }));
}

async function pendingInvitations(
  pageId: string,
): Promise<PendingInvitation[]> {
  // Compares against the current time, so this only runs per request.
  await connection();
  const rows = await db
    .select({
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      expiresAt: invitation.expiresAt,
    })
    .from(invitation)
    .where(
      and(
        eq(invitation.organizationId, pageId),
        eq(invitation.status, "pending"),
        gt(invitation.expiresAt, new Date()),
      ),
    )
    .orderBy(asc(invitation.createdAt));
  return rows.map((row) => ({ ...row, role: PageRole.parse(row.role) }));
}

const STATUSES = ["pending", "accepted", "rejected", "canceled"] as const;

async function invitationDetails(
  id: string,
): Promise<InvitationDetails | null> {
  // Compares against the current time, so this only runs per request.
  await connection();
  const rows = await db
    .select({
      id: invitation.id,
      email: invitation.email,
      status: invitation.status,
      expiresAt: invitation.expiresAt,
      slug: organization.slug,
      name: organization.name,
      title: pages.title,
      inviterName: user.name,
    })
    .from(invitation)
    .innerJoin(organization, eq(organization.id, invitation.organizationId))
    .innerJoin(pages, eq(pages.id, organization.id))
    .innerJoin(user, eq(user.id, invitation.inviterId))
    .where(eq(invitation.id, id));
  const row = rows[0];
  if (!row) return null;
  const known = STATUSES.find((s) => s === row.status) ?? "canceled";
  return {
    id: row.id,
    email: row.email,
    status:
      known === "pending" && row.expiresAt <= new Date() ? "expired" : known,
    page: { slug: row.slug as Slug, name: row.name, title: row.title },
    inviterName: row.inviterName,
  };
}

export const Members = {
  list,
  pendingInvitations,
  invitationDetails,
} as const;
