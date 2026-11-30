<img src="assets/icon.svg" width="64" height="64" alt="">

# Bedside News

Private pages for updates on someone you love. When someone is in the hospital, everyone wants to know how they're doing. Instead of answering the same texts all day, one person starts a page at [bedside.news](https://bedside.news), shares its password with friends and family, and posts updates there.

- **One page per person**, at `bedside.news/<name>`, in a color the owner picks.
- **Readers need no account or app.** They enter the page's password. A few people can be invited to post.
- **Updates reach people** as notifications on their phone or computer, or by email.
- **Free, with no ads.** It runs on free tiers so it can stay that way.

## Privacy

- Every page is behind its own password, and pages tell search engines not to index them.
- Update emails carry the update's title and a link, never its text.
- Photos are re-encoded on upload, which drops GPS location and camera details.
- Link previews show a page's title and the person's name, nothing from the updates.

## Stack

Next.js, Better Auth, Turso (libSQL), Drizzle, shadcn/ui, Nightmail for email, and web push. It runs on Vercel.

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
- **Invitations** are links (`/invite/<id>`) the inviter can copy from settings. With email configured, they're also emailed. The invitee signs in with the invited email to accept. With email configured, they must also prove they own it: the invitation page sends a sign-in link to the invited address if their account isn't verified yet. Without email there's no way to verify an address, so an invitation link works for anyone who signs up with the invited address first. Treat it like a password and share it only with the person invited.

## Email (optional)

Set `NIGHTMAIL_API_KEY` (a Send key) and `EMAIL_FROM` (e.g. `hello@bedside.news`) to send sign-in links, invitation emails and email updates through [Nightmail](https://nightmail.dev). The sender's domain must be verified in the Nightmail workspace. Without them, those options stay hidden and invitations are shared as links.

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

- `createdAt` is optional (defaults to now) and must include a timezone. `notify` (create only) defaults to `false`. A create answers `emailPaused: true` when `notify` was set but subscribers weren't emailed because the monthly email budget is used up (devices are still notified).
- Unknown fields are rejected. Errors are `{ "error": { "code", "message", "field" } }`.
- A page can publish 50 posts a day, from the site and the API together. Past that, creating a post answers `429` with code `too_many_posts` and a `Retry-After` header.
- One account can own at most 5 pages.
- Changes show on the page immediately; editing never re-sends notifications.
- Bodies are plain text, but `[text](https://…)` renders as a link (http and https only).

## Notifications

- **Push:** set `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` (`bunx web-push generate-vapid-keys`). Each page installs as its own Home Screen app (`/<slug>/manifest.webmanifest`), which iPhones require for notifications. A browser has one push subscription; the `push_subscriptions` table records which pages it follows. Only endpoints on known push services (FCM, Mozilla, Apple, WNS) are saved. A page notifies at most 500 devices, one address can turn on 20 new devices a day, and notifications go out 10 at a time with a 10-second timeout (`lib/push.ts`).
- **Email:** readers who can see a page enter an address on its notifications page (`/<slug>/notifications`). They get a confirmation email and only start getting updates after opening its link and pressing confirm (double opt-in). Posts with `notify` email every confirmed address with the update's title and a link, never its text.
  - Every update email has a signed unsubscribe link (`/<slug>/unsubscribe`) and one-click `List-Unsubscribe` headers that POST to `/api/pages/<slug>/unsubscribe`. Links are HMACs with `BETTER_AUTH_SECRET`, so they need no sign-in or page password; unsubscribing deletes the row.
  - Wording lives in `lib/update-email.ts`. Sending is batched 100 at a time (`lib/email.ts`); a refused batch is retried one email at a time, and failures are logged without affecting the post.
  - Nightmail's free tier covers 5,000 emails a month, and a new workspace is limited while it's evaluated. Each notified post costs one email per confirmed subscriber, so a busy page with many subscribers can use that up. Check usage in the Nightmail dashboard.
  - Every email is counted in `email_counts` before it's sent (`lib/email-budget.ts`). Past 4,000 in a month (UTC), confirmation, invitation and update emails stop and the person who triggered one is told; sign-in links keep going until 5,000. Skipped emails are logged.
  - Subscribing is limited to 5 requests an hour per address the request comes from, and 30 a day per page. Invitation emails are limited to 20 a day per inviting account; past that, the inviter copies the link instead.
  - `/privacy` and `/terms` are public and must not mention anything from a page's updates. Set `SUPPORT_EMAIL` to show a contact address on them.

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

## License

[AGPL-3.0](LICENSE). You can run, change and share it. If you run a changed version as a public service, publish your changes under the same license.
