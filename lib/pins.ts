import "server-only";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { pins, type Pin } from "@/db/schema";
import { PinInput } from "@/lib/pin-input";

export type { Pin };

// Cache tag for the pinned card. Expire it after any write.
const TAG = "pin";
const PIN_ID = 1;

async function get(): Promise<Pin | null> {
  "use cache";
  cacheLife("max");
  cacheTag(TAG);
  const rows = await db.select().from(pins).where(eq(pins.id, PIN_ID));
  return rows[0] ?? null;
}

async function set(input: PinInput): Promise<Pin> {
  const values = { ...input, updatedAt: new Date() };
  const [row] = await db
    .insert(pins)
    .values({ id: PIN_ID, ...values })
    .onConflictDoUpdate({ target: pins.id, set: values })
    .returning();
  return row;
}

async function clear(): Promise<boolean> {
  const deleted = await db
    .delete(pins)
    .where(eq(pins.id, PIN_ID))
    .returning({ id: pins.id });
  return deleted.length > 0;
}

export const Pins = {
  tag: TAG,
  parseForm: PinInput.fromForm,
  parseApi: PinInput.parseApi,
  get,
  set,
  clear,
} as const;
