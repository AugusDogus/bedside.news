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

## Passwords

Both are case insensitive. Changing one signs out everyone who used it.

- **Viewing:** `Doe`, set in `lib/access.ts`.
- **Posting:** the `POST_PASSWORD` env var (set it in `.env.local` locally and in Vercel project settings). Entering it on the password page also grants viewing. If it's unset, nobody can post.

## Posts API

For scripts. Authenticate with the `POSTS_API_TOKEN` env var (separate from the posting password):

```sh
H="Authorization: Bearer $POSTS_API_TOKEN"
curl -H "$H" https://bedside.news/api/posts                       # list, newest first, with ids
curl -H "$H" -d '{"title":"…","body":"…"}' https://bedside.news/api/posts
curl -H "$H" -d '{"title":"…","createdAt":"2026-10-24T14:23:00-05:00","notify":true}' https://bedside.news/api/posts
curl -H "$H" -X PATCH -d '{"body":"…"}' https://bedside.news/api/posts/42
curl -H "$H" -X DELETE https://bedside.news/api/posts/42           # and its photos

# Photos: multipart, with the post's JSON in a "post" field and one optional "alt" per photo, in order
curl -H "$H" -F 'post={"title":"…","notify":true}' -F photo=@a.jpg -F 'alt=What it shows' https://bedside.news/api/posts
curl -H "$H" -F photo=@b.jpg https://bedside.news/api/posts/42/photos   # add to an existing post
curl -H "$H" -X DELETE https://bedside.news/api/posts/42/photos/7
```

- `createdAt` is optional (defaults to now) and must include a timezone. `notify` (create only) defaults to `false`.
- Unknown fields are rejected. Errors are `{ "error": { "code", "message", "field" } }`.
- Changes show on the site immediately; editing never re-sends notifications.
- Bodies are plain text, but `[text](https://…)` renders as a link (http and https only).
- Photos must be JPEG, PNG or WebP (convert HEIC first), up to 6 per post and 4 MB per request. They're resized, saved as WebP with metadata such as GPS location stripped, stored in the `photos` table, and served at `/photos/:id` behind the site password.

## Text notifications

People with the site password can subscribe at `/subscribe`. When posting, check "Text subscribers about this update" to text everyone a short note with the title and a link.

- Sending goes through Telnyx on a 10DLC Sole Proprietor campaign. Set `TELNYX_API_KEY`, `TELNYX_PUBLIC_KEY` (Portal → Keys & Credentials → Public Key) and `TELNYX_FROM_NUMBER` in Vercel. Until all three are set, texting is hidden.
- Point the messaging profile's webhook at `https://bedside.news/api/telnyx/webhook` so STOP/START replies are mirrored in the `subscribers` table. Telnyx itself blocks opted-out numbers and sends the STOP/START/HELP auto-replies.
- Message wording lives in `lib/sms-text.ts` and must match the campaign's sample messages.
- `/privacy`, `/terms` and `/sms-opt-in.png` are public for carrier review and must not mention health details. Regenerate the screenshot if the subscribe form changes.

## Database

- Schema: `db/schema.ts`
- After changing the schema: `bun run db:generate`, then commit the new file in `drizzle/`.
- `bun run build` applies pending migrations before building, so deploys keep the database up to date.

## Deploying to Vercel

1. Push this repo to GitHub and import it as a Vercel project.
2. In the project, add the Turso integration (Storage tab) and connect a database. It sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
3. Redeploy. The build runs the migrations against the new database.
