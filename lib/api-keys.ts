import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { apiKeys } from "@/db/schema";

// Per-page keys for the posts API. A key works for its own page only.

export type ApiKeySummary = {
  id: string;
  label: string;
  start: string;
  createdAt: Date;
  lastUsedAt: Date | null;
};

const PREFIX = "bn_";
export const API_KEY_LABEL_MAX = 60;

function hash(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

// Returns the key itself, which is never stored and can't be shown again.
async function create(
  pageId: string,
  label: string,
): Promise<{ key: string; summary: ApiKeySummary }> {
  const key = `${PREFIX}${randomBytes(32).toString("base64url")}`;
  const [row] = await db
    .insert(apiKeys)
    .values({
      id: randomBytes(12).toString("base64url"),
      pageId,
      label,
      keyHash: hash(key),
      start: key.slice(0, PREFIX.length + 6),
      createdAt: new Date(),
    })
    .returning();
  return { key, summary: toSummary(row) };
}

function toSummary(row: typeof apiKeys.$inferSelect): ApiKeySummary {
  const { id, label, start, createdAt, lastUsedAt } = row;
  return { id, label, start, createdAt, lastUsedAt };
}

async function list(pageId: string): Promise<ApiKeySummary[]> {
  const rows = await db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.pageId, pageId))
    .orderBy(asc(apiKeys.createdAt));
  return rows.map(toSummary);
}

async function revoke(pageId: string, id: string): Promise<boolean> {
  const deleted = await db
    .delete(apiKeys)
    .where(and(eq(apiKeys.pageId, pageId), eq(apiKeys.id, id)))
    .returning({ id: apiKeys.id });
  return deleted.length > 0;
}

// The page a key belongs to, or null for an unknown or revoked key. Looked up
// by hash, so the comparison doesn't depend on how much of the key matches.
async function pageFor(key: string): Promise<string | null> {
  if (!key.startsWith(PREFIX)) return null;
  const rows = await db
    .select({ id: apiKeys.id, pageId: apiKeys.pageId })
    .from(apiKeys)
    .where(eq(apiKeys.keyHash, hash(key)));
  const row = rows[0];
  if (!row) return null;
  await db
    .update(apiKeys)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiKeys.id, row.id));
  return row.pageId;
}

export const ApiKeys = { create, list, revoke, pageFor } as const;
