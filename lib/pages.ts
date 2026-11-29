import "server-only";
import { and, eq, like } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { member, organization, pages } from "@/db/schema";
import { auth } from "@/lib/auth";
import type { PageSettingsInput } from "@/lib/page-input";
import { Slug } from "@/lib/slug";

// A person's updates page: the Better Auth organization (id, name, slug) plus
// the page's own settings. Server only: it carries the viewer password.
export type Page = {
  id: string;
  slug: Slug;
  name: string;
  title: string;
  viewerPassword: string;
  timeZone: string;
};

// Owners and admins manage the page; members post to it.
export type PageRole = "owner" | "admin" | "member";

export type PageSummary = Pick<Page, "id" | "slug" | "name" | "title"> & {
  role: PageRole;
};

const columns = {
  id: organization.id,
  slug: organization.slug,
  name: organization.name,
  title: pages.title,
  viewerPassword: pages.viewerPassword,
  timeZone: pages.timeZone,
};

function toPage(row: { [K in keyof typeof columns]: string }): Page {
  return { ...row, slug: row.slug as Slug };
}

function parseRole(role: string): PageRole {
  // Better Auth stores several roles comma-separated; the strongest wins.
  const roles = role.split(",").map((r) => r.trim());
  if (roles.includes("owner")) return "owner";
  if (roles.includes("admin")) return "admin";
  return "member";
}

// Cache tag for one page's settings. Expire it after changing them.
const tagFor = (slug: string) => `page:${slug}`;

async function bySlug(slug: Slug): Promise<Page | null> {
  "use cache";
  cacheLife("max");
  cacheTag(tagFor(slug));
  const rows = await db
    .select(columns)
    .from(organization)
    .innerJoin(pages, eq(pages.id, organization.id))
    .where(eq(organization.slug, slug));
  return rows[0] ? toPage(rows[0]) : null;
}

// The page at a URL segment, or null when there's none.
async function find(rawSlug: string): Promise<Page | null> {
  const slug = Slug.parse(rawSlug);
  return slug === null ? null : bySlug(slug);
}

async function byId(id: string): Promise<Page | null> {
  const rows = await db
    .select(columns)
    .from(organization)
    .innerJoin(pages, eq(pages.id, organization.id))
    .where(eq(organization.id, id));
  return rows[0] ? toPage(rows[0]) : null;
}

// The account's role on the page, or null when they aren't a member.
async function roleOf(
  pageId: string,
  userId: string,
): Promise<PageRole | null> {
  const rows = await db
    .select({ role: member.role })
    .from(member)
    .where(and(eq(member.organizationId, pageId), eq(member.userId, userId)));
  return rows[0] ? parseRole(rows[0].role) : null;
}

async function listForUser(userId: string): Promise<PageSummary[]> {
  const rows = await db
    .select({
      id: organization.id,
      slug: organization.slug,
      name: organization.name,
      title: pages.title,
      role: member.role,
    })
    .from(member)
    .innerJoin(organization, eq(organization.id, member.organizationId))
    .innerJoin(pages, eq(pages.id, organization.id))
    .where(eq(member.userId, userId))
    .orderBy(organization.name);
  return rows.map((row) => ({
    ...row,
    slug: row.slug as Slug,
    role: parseRole(row.role),
  }));
}

// The first free address for a page about `name`.
async function freeSlug(name: string): Promise<Slug> {
  const [first] = Slug.candidates(name);
  const root = first.replace(/-\d+$/, "");
  const taken = new Set(
    (
      await db
        .select({ slug: organization.slug })
        .from(organization)
        .where(like(organization.slug, `${root}%`))
    ).map((row) => row.slug),
  );
  for (const slug of Slug.candidates(name)) {
    if (!taken.has(slug)) return slug;
  }
  throw new Error("unreachable: Slug.candidates is infinite");
}

// Saves new settings. The address (slug) stays the same, so shared links
// keep working.
async function updateSettings(
  pageId: string,
  input: PageSettingsInput,
): Promise<void> {
  await db.transaction(async (tx) => {
    await tx
      .update(organization)
      .set({ name: input.name })
      .where(eq(organization.id, pageId));
    await tx
      .update(pages)
      .set({
        title: input.title,
        viewerPassword: input.viewerPassword,
        timeZone: input.timeZone,
      })
      .where(eq(pages.id, pageId));
  });
}

export type CreatePageResult =
  { ok: true; page: Page } | { ok: false; detail: string };

// Creates the organization with the account as its owner, then the page's
// settings. Removes the organization again if the settings can't be saved,
// so a failed create leaves nothing behind.
async function create(
  ownerId: string,
  input: PageSettingsInput,
): Promise<CreatePageResult> {
  const slug = await freeSlug(input.name);
  let organizationId: string;
  try {
    const created = await auth.api.createOrganization({
      body: { name: input.name, slug, userId: ownerId },
    });
    organizationId = created.id;
  } catch (error) {
    return {
      ok: false,
      detail: `createOrganization(${slug}) failed: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
  try {
    await db.insert(pages).values({
      id: organizationId,
      title: input.title,
      viewerPassword: input.viewerPassword,
      timeZone: input.timeZone,
      createdAt: new Date(),
    });
  } catch (error) {
    await db.delete(organization).where(eq(organization.id, organizationId));
    return {
      ok: false,
      detail: `Saving settings for page ${organizationId} failed, so it was removed: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
  return {
    ok: true,
    page: {
      id: organizationId,
      slug,
      name: input.name,
      title: input.title,
      viewerPassword: input.viewerPassword,
      timeZone: input.timeZone,
    },
  };
}

export const Pages = {
  tagFor,
  bySlug,
  find,
  byId,
  roleOf,
  listForUser,
  create,
  updateSettings,
} as const;
