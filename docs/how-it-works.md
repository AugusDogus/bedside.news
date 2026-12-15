# How it works

## Pages and people

- **Pages** are Better Auth organizations. The organization holds the page's name and address (`slug`); the `pages` table holds its title, reader password, color and time zone. Addresses come from the person's first name and are numbered only when taken (`john`, `john-2`).
- **Members** sign in with an account and can post. Owners and admins also change settings, invite people and manage API keys. Owners can delete the page.
- **Readers** don't need an account. They enter the page's password, which sets a cookie for that page only. Changing the password signs every reader out. A page with no password (it's optional) is open to anyone with the link.
- **Sign-in** is email and password. Google sign-in appears when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set, and emailed sign-in links appear when email is configured.
- **Starting a page** (`/new`) walks through who it's for, the password, the color and a first update, all kept in the browser until the last step asks for an account and publishes it.

## Invitations

Invitations are links (`/invite/<id>`) the inviter can copy from settings. With email configured, they're also emailed. The invitee signs in with the invited address to accept.

With email configured, the invitee must also prove they own that address: the invitation page sends a sign-in link to it if their account isn't verified yet. Without email there's no way to verify an address, so an invitation link works for anyone who signs up with the invited address first. Treat it like a password and share it only with the person invited.

## Notifications

Each page has one notifications page (`/<slug>/notifications`) where a reader picks this device, email, or both.

**On a device (web push).** Set `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` (`bunx web-push generate-vapid-keys`).

- Each page installs as its own Home Screen app (`/<slug>/manifest.webmanifest`), which iPhones require for notifications.
- A browser has one push subscription, and the `push_subscriptions` table records which pages it follows.
- Notifications go out 10 at a time with a 10-second timeout (`lib/push.ts`).

**By email.** Readers enter an address and get a confirmation email. Updates only start once they open its link and press confirm.

- A post with `notify` emails every confirmed address with the update's title and a link, never its text. The wording lives in `lib/update-email.ts`.
- Sending is batched 100 at a time (`lib/email.ts`). A refused batch is retried one email at a time, and failures are logged without affecting the post.
- Every update email has a signed unsubscribe link (`/<slug>/unsubscribe`) and one-click `List-Unsubscribe` headers that POST to `/api/pages/<slug>/unsubscribe`. Links are HMACs with `BETTER_AUTH_SECRET`, so they need no sign-in or page password. Unsubscribing deletes the row.

Editing a post never re-sends notifications.
