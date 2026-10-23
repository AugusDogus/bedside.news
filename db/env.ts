export type DbEnv = { url: string; authToken: string | undefined };

export function readDbEnv(): DbEnv {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    throw new Error(
      "TURSO_DATABASE_URL is not set, so the database cannot be opened. " +
        "Locally, copy .env.example to .env.local (uses file:local.db). " +
        "On Vercel, connect the Turso integration so it sets TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.",
    );
  }
  return { url, authToken: process.env.TURSO_AUTH_TOKEN || undefined };
}
