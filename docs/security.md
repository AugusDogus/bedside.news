# Security

## What's private

- Every page is behind its own password, checked on the server, unless its owner left the password blank: then anyone with the link can read it. Its photos are served only to people who can read it, and its API only answers that page's keys.
- The reader cookie is an HMAC of the page and its password with `BETTER_AUTH_SECRET`. It can't be forged, and changing the password signs every reader out.
- Pages tell search engines not to index them, and the sitemap lists only the home page, `/terms` and `/privacy`.
- A page's title and the person's name show before the password: on the password screen, in link previews and in the Home Screen app. Nothing from the updates does.
- Update emails carry an update's title and a link, never its text.
- Photos are re-encoded to WebP on upload, which drops GPS location and camera details. They're stored in the database and served only to readers of their page.
- API keys are random, stored only as SHA-256 hashes, and work for one page.

## Limits

All counted in the `rate_counters` table (`lib/rate-counter.ts`), with one atomic update per attempt so parallel requests can't slip past.

- **Reader passwords:** 10 guesses per page per address every 15 minutes (IPv6 grouped by /64), and 100 wrong guesses an hour per page from everyone together. New or changed passwords need 6 characters, or can be left blank.
- **Email updates:** 5 sign-up requests an hour per address, and 30 a day per page.
- **Invitation emails:** 20 a day per inviting account. Past that, the inviter copies the link instead.
- **Devices:** 500 per page, and 20 new ones a day per address. Only endpoints on known push services (FCM, Mozilla, Apple, WNS) are saved.
- **Posts and pages:** 50 posts a day per page, and 5 pages per account.

## Email budget

Nightmail's free tier covers 5,000 emails a month. Every email is counted in `email_counts` before it's sent (`lib/email-budget.ts`). Past 4,000 in a month (UTC), confirmation, invitation and update emails stop, and whoever triggered one is told. Sign-in links keep going until 5,000. Skipped emails are logged.

## Reporting a problem

Email the address on [bedside.news/privacy](https://bedside.news/privacy) rather than opening a public issue.
