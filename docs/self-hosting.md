# Self-hosting

Bedside News is a Next.js app with a libSQL database. bedside.news runs on Vercel with Turso, on free tiers.

## Environment

`.env.example` lists every variable.

| Variable                                   | Needed for                                                                                                                                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`   | The database. Locally, `file:local.db` and no token.                                                                                                                      |
| `BETTER_AUTH_SECRET`                       | Accounts, reader cookies and unsubscribe links. `openssl rand -base64 32`.                                                                                                |
| `BETTER_AUTH_URL`                          | The site's public address, e.g. `https://bedside.news`.                                                                                                                   |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional Google sign-in. Redirect URI: `<BETTER_AUTH_URL>/api/auth/callback/google`.                                                                                      |
| `NIGHTMAIL_API_KEY`, `EMAIL_FROM`          | Optional email: sign-in links, invitations and email updates through [Nightmail](https://nightmail.dev). The sender's domain must be verified in the Nightmail workspace. |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`    | Optional notifications on devices. `bunx web-push generate-vapid-keys`.                                                                                                   |
| `SUPPORT_EMAIL`                            | Optional contact address on `/privacy` and `/terms`.                                                                                                                      |

Without email, its options stay hidden and invitations are shared as links. Without VAPID keys, readers only get the email option.

The app reads the client's address from `x-forwarded-for` (`lib/client-ip.ts`) for rate limits. Vercel sets that header itself. Behind any other host, make sure your proxy overwrites it, or a client can send its own.

## Database

- The schema is `db/schema.ts`, with Better Auth's tables in `db/auth-schema.ts`.
- There are no migration files. `bun run db:push` makes the database match the schema, and `bun run dev` runs it first.
- drizzle-kit asks before any change that would lose data or might be a rename, so run it in a terminal and read the prompt before agreeing.

## Deploying to Vercel

1. Import the repo as a Vercel project.
2. Add the Turso integration (Storage tab). Connect one database to Production and a separate one to Preview and Development, so preview deployments never touch real pages. Each sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` for its environments.
3. Set `BETTER_AUTH_SECRET` for each environment, with a different value for Preview than for Production. Set `BETTER_AUTH_URL` for Production; preview deployments use their own Vercel addresses. Add any optional variables.
4. Push the schema to each database, passing its credentials in the shell (copy them from the project's environment variables):

   ```sh
   TURSO_DATABASE_URL=libsql://… TURSO_AUTH_TOKEN=… bun run db:push
   ```

   Do this again whenever the schema changes, before deploying code that needs it.

5. Add the domain, then redeploy.

`/privacy` and `/terms` are public and must not mention anything from a page's updates.
