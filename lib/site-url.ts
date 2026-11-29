// Absolute links for things read outside the browser: emails, texts and
// copied invitation links. BETTER_AUTH_URL is the site's public address.

function origin(): string {
  return (process.env.BETTER_AUTH_URL ?? "http://localhost:3000").replace(
    /\/+$/,
    "",
  );
}

// "/john" -> "https://bedside.news/john"
function absolute(path: string): string {
  return `${origin()}${path.startsWith("/") ? path : `/${path}`}`;
}

// "https://bedside.news/john" -> "bedside.news/john", for display.
function display(path: string): string {
  return absolute(path).replace(/^https?:\/\//, "");
}

export const SiteUrl = { origin, absolute, display } as const;
