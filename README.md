<img src="assets/icon.svg" width="64" height="64" alt="">

# bedside.news

A small, password-protected timeline of health updates for John.

Next.js, Turso (libSQL), Drizzle, shadcn/ui.

## Local development

```sh
bun install
cp .env.example .env.local   # uses a local SQLite file: file:local.db
bun run db:migrate
bun run dev
```

The site password is `Doe` (case insensitive). It lives in `lib/access.ts`.
Changing it signs everyone out.

## Database

- Schema: `db/schema.ts`
- After changing the schema: `bun run db:generate`, then commit the new file in `drizzle/`.
- `bun run build` applies pending migrations before building, so deploys keep the database up to date.

## Deploying to Vercel

1. Push this repo to GitHub and import it as a Vercel project.
2. In the project, add the Turso integration (Storage tab) and connect a database. It sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
3. Redeploy. The build runs the migrations against the new database.
