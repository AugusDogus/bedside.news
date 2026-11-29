<img src="assets/icon.svg" width="64" height="64" alt="">

# Bedside News

Private pages for updates on someone you love. Someone starts a page at `bedside.news/<name>`, shares its password with friends and family, and invites a few people to post.

Next.js, Better Auth, Turso (libSQL), Drizzle, shadcn/ui.

## Local development

```sh
bun install
cp .env.example .env.local   # uses a local SQLite file: file:local.db
# set BETTER_AUTH_SECRET in .env.local (openssl rand -base64 32)
bun run dev                  # pushes db/schema.ts to the database first
```

Open `http://localhost:3000`, create an account, and start a page.

Run `bun test`, `bunx tsc --noEmit` and `bun run lint` before pushing.

## How pages work

- **Pages** are Better Auth organizations. The organization holds the page's name and address (`slug`); the `pages` table holds its title, reader password and time zone. Addresses come from the person's first name and are numbered only when taken (`john`, `john-2`).
- **Members** sign in with an account and can post. Owners and admins also change settings, invite people and manage API keys. Owners can delete the page.
- **Readers** don't need an account. They enter the page's password, which sets a cookie for that page only. Changing the password signs every reader out.
- **Sign-in** is email and password. Google sign-in appears when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set; emailed sign-in links appear when email is configured.
- **Invitations** are links (`/invite/<id>`) the inviter can copy from settings. With email configured, they're also emailed. The invitee signs in with the invited email to accept.

## Email (optional)

Set `NIGHTMAIL_API_KEY` (a Send key) and `EMAIL_FROM` (e.g. `hello@bedside.news`) to send sign-in links and invitation emails through [Nightmail](https://nightmail.dev). The sender's domain must be verified in the Nightmail workspace. Without them, those options stay hidden and invitations are shared as links.

## Posts API

Each page has its own API keys, made and revoked under the page's **Settings → API keys**. A key only works for its page.

```sh
H="Authorization: Bearer $KEY"
API=https://bedside.news/api/pages/john
curl -H "$H" $API/posts                                    # list, newest first, with ids
curl -H "$H" -d '{"title":"…","body":"…"}' $API/posts
curl -H "$H" -d '{"title":"…","createdAt":"2026-10-24T14:23:00-05:00","notify":true}' $API/posts
curl -H "$H" -F 'post={"title":"…"}' -F photo=@picture.jpg -F 'alt=What it shows' $API/posts
curl -H "$H" -X PATCH -d '{"body":"…"}' $API/posts/42
curl -H "$H" -X DELETE $API/posts/42
curl -H "$H" -F photo=@another.jpg $API/posts/42/photos
curl -H "$H" -X DELETE $API/posts/42/photos/7
curl -H "$H" -X PUT -d '{"title":"…","url":"https://…","postId":42}' $API/pin
```

- `createdAt` is optional (defaults to now) and must include a timezone. `notify` (create only) defaults to `false`.
- Unknown fields are rejected. Errors are `{ "error": { "code", "message", "field" } }`.
- Changes show on the page immediately; editing never re-sends notifications.
- Bodies are plain text, but `[text](https://…)` renders as a link (http and https only).

## Notifications

- **Push:** set `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` (`bunx web-push generate-vapid-keys`). Each page installs as its own Home Screen app (`/<slug>/manifest.webmanifest`), which iPhones require for notifications. A browser has one push subscription; the `push_subscriptions` table records which pages it follows.
- **Texts:** sending goes through Telnyx on a 10DLC campaign. Set `TELNYX_API_KEY`, `TELNYX_PUBLIC_KEY` (Portal → Keys & Credentials → Public Key) and `TELNYX_FROM_NUMBER`. Until all three are set, texting is hidden.
  - Every page texts from the same number, so each message names the page. A STOP reply blocks the whole number, so it opts that phone out of every page; START turns them all back on.
  - Point the messaging profile's webhook at `https://bedside.news/api/telnyx/webhook` so STOP/START replies are mirrored in the `subscribers` table.
  - Message wording lives in `lib/sms-text.ts` and must match the campaign's sample messages.
  - `/privacy`, `/terms` and `/sms-opt-in.png` are public for carrier review and must not mention anything from a page's updates. Set `SUPPORT_EMAIL` to show a contact address on them. Regenerate the screenshot if the subscribe form changes.

## Database

- Schema: `db/schema.ts` (Better Auth's tables are in `db/auth-schema.ts`).
- There are no migration files. `bun run db:push` makes the database match the schema, and `bun run dev` runs it first.
- drizzle-kit asks before any change that would lose data. Read the prompt before agreeing.

## Deploying to Vercel

1. Push this repo to GitHub and import it as a Vercel project.
2. Add the Turso integration (Storage tab). Connect one database to Production and a separate one to Preview and Development, so preview deployments never touch real pages. Each sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` for its environments.
3. Set `BETTER_AUTH_SECRET` everywhere and `BETTER_AUTH_URL` (the site's public address, e.g. `https://bedside.news`) for Production, plus any optional variables from `.env.example`. Preview deployments use their Vercel addresses instead of `BETTER_AUTH_URL`.
4. Push the schema to the production database, passing its credentials in the shell (copy them from the Vercel project's environment variables):

   ```sh
   TURSO_DATABASE_URL=libsql://… TURSO_AUTH_TOKEN=… bun run db:push
   ```

   Do the same for the preview database. Do this again whenever the schema changes, before deploying code that needs it.
5. Add the domain, then redeploy.

Google sign-in needs an OAuth client with the redirect URI `<BETTER_AUTH_URL>/api/auth/callback/google`.
