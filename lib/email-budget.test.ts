import { beforeEach, describe, expect, test } from "bun:test";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "@/db/schema";
import { EMAIL_BUDGET, EmailBudget } from "./email-budget";

const now = new Date("2026-11-29T12:00:00Z");
const nextMonth = new Date("2026-12-01T00:00:00Z");

let db: ReturnType<typeof drizzle<typeof schema>>;

beforeEach(async () => {
  const client = createClient({ url: ":memory:" });
  // Same table as db/schema.ts emailCounts.
  await client.execute(
    "CREATE TABLE email_counts (period text NOT NULL, kind text NOT NULL, count integer NOT NULL, PRIMARY KEY (period, kind))",
  );
  db = drizzle(client, { schema });
});

async function counts() {
  const rows = await db.select().from(schema.emailCounts);
  return Object.fromEntries(
    rows.map((r) => [`${r.period} ${r.kind}`, r.count]),
  );
}

describe("EmailBudget", () => {
  test("counts each kind by day and all kinds by month", async () => {
    await EmailBudget.reserve(db, "update", 3, now);
    await EmailBudget.reserve(db, "sign_in", 1, now);
    expect(await counts()).toEqual({
      "2026-11 all": 4,
      "2026-11-29 update": 3,
      "2026-11-29 sign_in": 1,
    });
  });

  test("stops optional emails at the optional limit, but not sign-in links", async () => {
    const optional = EMAIL_BUDGET.optionalMonthly;
    expect(
      (await EmailBudget.reserve(db, "update", optional - 1, now)).ok,
    ).toBe(true);
    expect(await EmailBudget.reserve(db, "update", 2, now)).toEqual({
      ok: false,
      limit: optional,
      monthlyCount: optional - 1,
    });
    expect((await EmailBudget.reserve(db, "invitation", 1, now)).ok).toBe(true);
    expect(await EmailBudget.allows(db, "subscribe_confirmation", now)).toBe(
      false,
    );
    expect((await EmailBudget.reserve(db, "invitation", 1, now)).ok).toBe(
      false,
    );
    expect(await EmailBudget.allows(db, "sign_in", now)).toBe(true);
    expect((await EmailBudget.reserve(db, "sign_in", 1, now)).ok).toBe(true);
  });

  test("stops sign-in links at the hard limit", async () => {
    await EmailBudget.reserve(db, "sign_in", EMAIL_BUDGET.hardMonthly, now);
    expect((await EmailBudget.reserve(db, "sign_in", 1, now)).ok).toBe(false);
    expect(await EmailBudget.allows(db, "sign_in", now)).toBe(false);
  });

  test("refuses atomically when parallel sends race for the last emails", async () => {
    await EmailBudget.reserve(
      db,
      "update",
      EMAIL_BUDGET.optionalMonthly - 5,
      now,
    );
    const results = await Promise.all(
      Array.from({ length: 20 }, () =>
        EmailBudget.reserve(db, "subscribe_confirmation", 1, now),
      ),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(5);
    expect((await counts())["2026-11 all"]).toBe(EMAIL_BUDGET.optionalMonthly);
  });

  test("release gives back unsent emails", async () => {
    await EmailBudget.reserve(db, "update", 10, now);
    await EmailBudget.release(db, "update", 4, now);
    expect(await counts()).toEqual({
      "2026-11 all": 6,
      "2026-11-29 update": 6,
    });
  });

  test("starts over each month", async () => {
    await EmailBudget.reserve(db, "update", EMAIL_BUDGET.optionalMonthly, now);
    expect(await EmailBudget.allows(db, "update", now)).toBe(false);
    expect(await EmailBudget.allows(db, "update", nextMonth)).toBe(true);
  });
});
