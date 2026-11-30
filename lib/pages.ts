import "server-only";
import { and, count, eq, inArray, like } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import {
  apiKeys,
  member,
  organization,
  pages,
  photos,
  pins,
  posts,
  pushSubscriptions,
  rateCounters,
  subscribers,
} from "@/db/schema";
import { auth } from "@/lib/auth";
import { PageColor } from "@/lib/page-color";
import type { PageSettingsInput } from "@/lib/page-input";
import { PageRole } from "@/lib/page-role";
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
  color: PageColor;
};

export type { PageRole };

export type PageSummary = Pick<
  Page,
  "id" | "slug" | "name" | "title" | "color"
> & {
  role: PageRole;
};

const columns = {
  id: organization.id,
  slug: organization.slug,
  name: organization.name,
  title: pages.title,
  viewerPassword: pages.viewerPassword,
  timeZone: pages.timeZone,
  color: pages.color,
};

// A stored color the app no longer offers shows as the default.
function storedColor(value: string): PageColor {
  return PageColor.parse(value) ?? PageColor.default;
}

function toPage(row: { [K in keyof typeof columns]: string }): Page {
  return { ...row, slug: row.slug as Slug, color: storedColor(row.color) };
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
  return rows[0] ? PageRole.parse(rows[0].role) : null;
}

async function listForUser(userId: string): Promise<PageSummary[]> {
  const rows = await db
    .select({
      id: organization.id,
      slug: organization.slug,
      name: organization.name,
      title: pages.title,
      color: pages.color,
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
    color: storedColor(row.color),
    role: PageRole.parse(row.role),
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
        color: input.color,
      })
      .where(eq(pages.id, pageId));
  });
}

// Deletes everything that belongs to a page: posts, photos, the pin,
// subscribers, push subscriptions, API keys and rate-limit counts, then its
// settings. Explicit rather than relying on cascades, in case foreign keys
// aren't enforced. The organization itself is deleted through Better Auth
// afterwards.
async function removeContent(pageId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const postIds = tx
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.pageId, pageId));
    await tx.delete(photos).where(inArray(photos.postId, postIds));
    await tx.delete(posts).where(eq(posts.pageId, pageId));
    await tx.delete(pins).where(eq(pins.pageId, pageId));
    await tx.delete(subscribers).where(eq(subscribers.pageId, pageId));
    await tx
      .delete(pushSubscriptions)
      .where(eq(pushSubscriptions.pageId, pageId));
    await tx.delete(apiKeys).where(eq(apiKeys.pageId, pageId));
    // Every page-scoped rate-limit key has the page id in it.
    await tx.delete(rateCounters).where(like(rateCounters.key, `%:${pageId}%`));
    await tx.delete(pages).where(eq(pages.id, pageId));
  });
}

// Pages one account can own, so one account can't take many addresses.
export const PAGES_PER_ACCOUNT = 5;

export type CreatePageResult =
  | { ok: true; page: Page }
  | { ok: false; reason: "limit_reached" }
  | { ok: false; reason: "failed"; detail: string };

async function ownedCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ count: count() })
    .from(member)
    .where(and(eq(member.userId, userId), eq(member.role, "owner")));
  return row?.count ?? 0;
}

// Creates the organization with the account as its owner, then the page's
// settings. Removes the organization again if the settings can't be saved,
// so a failed create leaves nothing behind.
async function create(
  ownerId: string,
  input: PageSettingsInput,
): Promise<CreatePageResult> {
  if ((await ownedCount(ownerId)) >= PAGES_PER_ACCOUNT) {
    return { ok: false, reason: "limit_reached" };
  }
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
      reason: "failed",
      detail: `createOrganization(${slug}) failed: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
  try {
    await db.insert(pages).values({
      id: organizationId,
      title: input.title,
      viewerPassword: input.viewerPassword,
      timeZone: input.timeZone,
      color: input.color,
      createdAt: new Date(),
    });
  } catch (error) {
    await db.delete(organization).where(eq(organization.id, organizationId));
    return {
      ok: false,
      reason: "failed",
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
      color: input.color,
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
  freeSlug,
  create,
  updateSettings,
  removeContent,
} as const;
