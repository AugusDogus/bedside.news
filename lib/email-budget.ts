import { and, eq, sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import type * as schema from "@/db/schema";
import { emailCounts } from "@/db/schema";

// Keeps Bedside News inside Nightmail's free tier, which sends 5,000 emails a
// month. Every email is counted (email_counts) before it's sent. Past
// OPTIONAL_MONTHLY, only sign-in links still go out, so people can always get
// into their accounts; past HARD_MONTHLY nothing is sent. Months are UTC.
//
// Takes the database as an argument so tests can use an in-memory one.
export const EMAIL_BUDGET = {
  // Room under the free tier kept for sign-in links.
  optionalMonthly: 4000,
  // Nightmail's free tier.
  hardMonthly: 5000,
} as const;

export const EMAIL_KINDS = [
  "sign_in",
  "subscribe_confirmation",
  "invitation",
  "update",
] as const;

export type EmailKind = (typeof EMAIL_KINDS)[number];

export type BudgetCheck =
  { ok: true } | { ok: false; limit: number; monthlyCount: number };

type Db = LibSQLDatabase<typeof schema>;

// The month total is kept in its own row, so reserving is one atomic upsert.
const TOTAL = "all";

function limitFor(kind: EmailKind): number {
  return kind === "sign_in"
    ? EMAIL_BUDGET.hardMonthly
    : EMAIL_BUDGET.optionalMonthly;
}

const month = (now: Date) => now.toISOString().slice(0, 7);
const day = (now: Date) => now.toISOString().slice(0, 10);

async function add(
  db: Db,
  period: string,
  kind: string,
  count: number,
): Promise<number> {
  const [row] = await db
    .insert(emailCounts)
    .values({ period, kind, count })
    .onConflictDoUpdate({
      target: [emailCounts.period, emailCounts.kind],
      set: { count: sql`${emailCounts.count} + ${count}` },
    })
    .returning({ count: emailCounts.count });
  return row.count;
}

// Counts `count` emails of `kind` about to be sent, or refuses all of them
// if they'd go over the kind's monthly limit.
async function reserve(
  db: Db,
  kind: EmailKind,
  count: number,
  now: Date = new Date(),
): Promise<BudgetCheck> {
  if (count <= 0) return { ok: true };
  const total = await add(db, month(now), TOTAL, count);
  const limit = limitFor(kind);
  if (total > limit) {
    await add(db, month(now), TOTAL, -count);
    return { ok: false, limit, monthlyCount: total - count };
  }
  await add(db, day(now), kind, count);
  return { ok: true };
}

// Gives back reserved emails that weren't sent after all.
async function release(
  db: Db,
  kind: EmailKind,
  count: number,
  now: Date = new Date(),
): Promise<void> {
  if (count <= 0) return;
  await add(db, month(now), TOTAL, -count);
  await add(db, day(now), kind, -count);
}

// Whether one more email of `kind` would be sent right now.
async function allows(
  db: Db,
  kind: EmailKind,
  now: Date = new Date(),
): Promise<boolean> {
  const [row] = await db
    .select({ count: emailCounts.count })
    .from(emailCounts)
    .where(
      and(eq(emailCounts.period, month(now)), eq(emailCounts.kind, TOTAL)),
    );
  return (row?.count ?? 0) < limitFor(kind);
}

export const EmailBudget = { reserve, release, allows } as const;
