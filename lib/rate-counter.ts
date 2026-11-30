import { eq, lte, sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import type * as schema from "@/db/schema";
import { rateCounters } from "@/db/schema";

// Fixed-window rate limits, counted in the rate_counters table. Each hit
// counts itself and reads the new count in one upsert, so parallel requests
// can't all slip under the limit. Takes the database as an argument so tests
// can use an in-memory one; server code passes `db` from "@/db".

export type RateRule = { limit: number; windowMs: number };

export type RateCheck = { ok: true } | { ok: false; retryAfterMinutes: number };

type Db = LibSQLDatabase<typeof schema>;

type CounterRow = { count: number; windowEndsAt: Date };

// How often a hit also deletes counters whose window has ended, so rows for
// one-off visitors don't pile up.
const PRUNE_CHANCE = 0.01;

function decide(row: CounterRow, rule: RateRule, now: Date): RateCheck {
  if (row.count <= rule.limit) return { ok: true };
  const waitMs = row.windowEndsAt.getTime() - now.getTime();
  return {
    ok: false,
    retryAfterMinutes: Math.max(1, Math.ceil(waitMs / 60000)),
  };
}

// Counts one more for `key` and says whether it's within the rule. A hit
// that's refused still counts, which only matters until the window ends.
async function hit(
  db: Db,
  key: string,
  rule: RateRule,
  now: Date = new Date(),
): Promise<RateCheck> {
  const endsAt = now.getTime() + rule.windowMs;
  const ended = sql`${rateCounters.windowEndsAt} <= ${now.getTime()}`;
  const [row] = await db
    .insert(rateCounters)
    .values({ key, count: 1, windowEndsAt: new Date(endsAt) })
    .onConflictDoUpdate({
      target: rateCounters.key,
      set: {
        count: sql`CASE WHEN ${ended} THEN 1 ELSE ${rateCounters.count} + 1 END`,
        windowEndsAt: sql`CASE WHEN ${ended} THEN ${endsAt} ELSE ${rateCounters.windowEndsAt} END`,
      },
    })
    .returning({
      count: rateCounters.count,
      windowEndsAt: rateCounters.windowEndsAt,
    });
  if (Math.random() < PRUNE_CHANCE) await prune(db, now);
  return decide(row, rule, now);
}

// Takes back one hit, e.g. when an attempt turned out fine.
async function release(db: Db, key: string): Promise<void> {
  await db
    .update(rateCounters)
    .set({ count: sql`max(${rateCounters.count} - 1, 0)` })
    .where(eq(rateCounters.key, key));
}

async function clear(db: Db, key: string): Promise<void> {
  await db.delete(rateCounters).where(eq(rateCounters.key, key));
}

// An ended window counts the same as no row, so these are safe to drop.
async function prune(db: Db, now: Date = new Date()): Promise<void> {
  await db.delete(rateCounters).where(lte(rateCounters.windowEndsAt, now));
}

export const RateCounter = { hit, release, clear, prune, decide } as const;
