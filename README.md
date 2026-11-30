<p align="center">
  <img src="assets/icon.svg" width="72" height="72" alt="Bedside News logo">
</p>

<h1 align="center">Bedside News</h1>

<p align="center">
  Private pages for updates on someone you love. Free, with no ads.<br>
  Live at <a href="https://bedside.news">bedside.news</a>.
</p>

<p align="center">
  <a href="docs/media/demo.mp4"><img src="docs/media/demo.webp" width="960" alt="Demo: a reader opens John's Health Updates, enters the password and scrolls a timeline of updates from the past few days, with photos of a sunrise and tulips. Someone who posts then adds an update, Sitting up and asking for coffee, with a photo and notify turned on, and it appears at the top of the timeline. It ends on the page where readers choose notifications on their device or by email."></a>
</p>

When someone is in the hospital, everyone wants to know how they're doing. One person starts a page, shares its password with family and friends, and posts updates there instead of answering the same texts all day.

## Features

- **A page per person** at `bedside.news/<name>`, in a color its owner picks, with its own tab icon and Home Screen app.
- **Nothing for readers to install.** They open the link and enter the page's password. No account needed.
- **Notifications or email** for new updates, whichever each reader prefers. Emails carry an update's title and a link, never the update itself.
- **A few people can post,** by invitation, with photos. Location and camera details are stripped on upload.
- **Set up a whole page before signing up,** first update included.
- **A posts API** with keys per page, for posting from scripts or agents.

## Develop

```sh
bun install
cp .env.example .env.local   # set BETTER_AUTH_SECRET (openssl rand -base64 32)
bun run dev
```

Open `http://localhost:3000` and start a page. It runs on a local SQLite file; email, Google sign-in and notifications turn on when their variables are set. Run `bun test`, `bunx tsc --noEmit` and `bun run lint` before pushing.

## Docs

- [How it works](docs/how-it-works.md): pages, members, readers, invitations and notifications
- [Self-hosting](docs/self-hosting.md): environment variables, the database, deploying to Vercel
- [Posts API](docs/api.md): posting, editing and photos with an API key
- [Security](docs/security.md): what's private, rate limits and the email budget

AGPL-3.0.
