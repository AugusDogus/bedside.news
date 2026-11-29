import "server-only";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { pins, type Pin } from "@/db/schema";
import { PinInput } from "@/lib/pin-input";

export type { Pin };

// Cache tag for a page's pinned card. Expire it after any write.
const tagFor = (pageId: string) => `pin:${pageId}`;

async function get(pageId: string): Promise<Pin | null> {
  "use cache";
  cacheLife("max");
  cacheTag(tagFor(pageId));
  const rows = await db.select().from(pins).where(eq(pins.pageId, pageId));
  return rows[0] ?? null;
}

async function set(pageId: string, input: PinInput): Promise<Pin> {
  const values = { ...input, updatedAt: new Date() };
  const [row] = await db
    .insert(pins)
    .values({ pageId, ...values })
    .onConflictDoUpdate({ target: pins.pageId, set: values })
    .returning();
  return row;
}

async function clear(pageId: string): Promise<boolean> {
  const deleted = await db
    .delete(pins)
    .where(eq(pins.pageId, pageId))
    .returning({ pageId: pins.pageId });
  return deleted.length > 0;
}

export const Pins = {
  tagFor,
  parseForm: PinInput.fromForm,
  parseApi: PinInput.parseApi,
  get,
  set,
  clear,
} as const;
