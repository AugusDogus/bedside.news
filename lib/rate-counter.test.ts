import { beforeEach, describe, expect, test } from "bun:test";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "@/db/schema";
import { RateCounter, type RateRule } from "./rate-counter";

const start = new Date("2026-11-29T12:00:00Z");
const later = (ms: number) => new Date(start.getTime() + ms);
const rule: RateRule = { limit: 3, windowMs: 60_000 };

function memoryDb() {
  const client = createClient({ url: ":memory:" });
  return { client, db: drizzle(client, { schema }) };
}

let db: ReturnType<typeof memoryDb>["db"];

beforeEach(async () => {
  const memory = memoryDb();
  // Same table as db/schema.ts rateCounters.
  await memory.client.execute(
    "CREATE TABLE rate_counters (key text PRIMARY KEY NOT NULL, count integer NOT NULL, window_ends_at integer NOT NULL)",
  );
  db = memory.db;
});

describe("RateCounter.hit", () => {
  test("allows up to the limit in a window, then refuses until it ends", async () => {
    for (let i = 0; i < rule.limit; i++) {
      expect((await RateCounter.hit(db, "k", rule, start)).ok).toBe(true);
    }
    expect(await RateCounter.hit(db, "k", rule, later(1_000))).toEqual({
      ok: false,
      retryAfterMinutes: 1,
    });
    expect((await RateCounter.hit(db, "k", rule, later(60_000))).ok).toBe(true);
  });

  test("counts parallel hits atomically", async () => {
    const wide: RateRule = { limit: 10, windowMs: 60_000 };
    const results = await Promise.all(
      Array.from({ length: 50 }, () => RateCounter.hit(db, "k", wide, start)),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(10);
    const [row] = await db.select().from(schema.rateCounters);
    expect(row.count).toBe(50);
  });

  test("keeps keys apart", async () => {
    for (let i = 0; i < rule.limit; i++) {
      await RateCounter.hit(db, "a", rule, start);
    }
    expect((await RateCounter.hit(db, "b", rule, start)).ok).toBe(true);
  });

  test("release gives one back and clear starts over", async () => {
    for (let i = 0; i < rule.limit; i++) {
      await RateCounter.hit(db, "k", rule, start);
    }
    await RateCounter.release(db, "k");
    expect((await RateCounter.hit(db, "k", rule, start)).ok).toBe(true);
    expect((await RateCounter.hit(db, "k", rule, start)).ok).toBe(false);
    await RateCounter.clear(db, "k");
    expect((await RateCounter.hit(db, "k", rule, start)).ok).toBe(true);
  });

  test("prune drops only ended windows", async () => {
    await RateCounter.hit(db, "old", rule, start);
    await RateCounter.hit(db, "new", rule, later(30_000));
    await RateCounter.prune(db, later(60_000));
    const keys = (await db.select().from(schema.rateCounters)).map(
      (r) => r.key,
    );
    expect(keys).toEqual(["new"]);
  });
});

describe("RateCounter.decide", () => {
  test("rounds the wait up to whole minutes, at least one", () => {
    const row = { count: 4, windowEndsAt: later(90_000) };
    expect(RateCounter.decide(row, rule, start)).toEqual({
      ok: false,
      retryAfterMinutes: 2,
    });
    expect(
      RateCounter.decide({ ...row, windowEndsAt: later(1) }, rule, start),
    ).toEqual({ ok: false, retryAfterMinutes: 1 });
    expect(RateCounter.decide({ ...row, count: 3 }, rule, start)).toEqual({
      ok: true,
    });
  });
});
