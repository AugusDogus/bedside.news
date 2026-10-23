import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";
import { readDbEnv } from "./db/env";

loadEnvConfig(process.cwd());

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./drizzle",
  dialect: "turso",
  dbCredentials: readDbEnv(),
});
