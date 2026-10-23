import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { readDbEnv } from "./env";
import * as schema from "./schema";

export const db = drizzle(createClient(readDbEnv()), { schema });
