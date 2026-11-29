import "server-only";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { passwordGuesses } from "@/db/schema";
import { GuessWindow, type GuessCheck } from "@/lib/guess-window";

// Applies the guess limit (lib/guess-window.ts) to a page's password form,
// per page and IP address.

async function keyFor(pageId: string): Promise<string> {
  const forwarded = (await headers()).get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "unknown";
  return `${pageId}:${ip}`;
}

async function read(key: string): Promise<GuessWindow | null> {
  const rows = await db
    .select()
    .from(passwordGuesses)
    .where(eq(passwordGuesses.key, key));
  return rows[0] ?? null;
}

async function check(pageId: string): Promise<GuessCheck> {
  return GuessWindow.check(await read(await keyFor(pageId)), new Date());
}

async function recordFailure(pageId: string): Promise<void> {
  const key = await keyFor(pageId);
  const next = GuessWindow.afterFailure(await read(key), new Date());
  await db
    .insert(passwordGuesses)
    .values({ key, ...next })
    .onConflictDoUpdate({ target: passwordGuesses.key, set: next });
}

async function clear(pageId: string): Promise<void> {
  await db
    .delete(passwordGuesses)
    .where(eq(passwordGuesses.key, await keyFor(pageId)));
}

export const GuessLimit = { check, recordFailure, clear } as const;
