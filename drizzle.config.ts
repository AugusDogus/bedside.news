import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";
import { readDbEnv } from "./db/env";

// Development mode: reads .env.local but never .env.production*, so a stray
// production env file can't point a local push at the live database.
// Variables already set in the shell win, which is how production is pushed.
loadEnvConfig(process.cwd(), true);

// No migration files: `bun run db:push` makes the database match db/schema.ts.
export default defineConfig({
  schema: "./db/schema.ts",
  dialect: "turso",
  dbCredentials: readDbEnv(),
});
