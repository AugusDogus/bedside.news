// The site's public address, for Better Auth and for absolute links read
// outside the browser: emails, texts and copied invitation links.
//
// Production sets BETTER_AUTH_URL. Preview deployments have no fixed address,
// so they use the Vercel addresses Vercel sets on every deployment.

type SiteEnv = {
  BETTER_AUTH_URL?: string;
  VERCEL_BRANCH_URL?: string;
  VERCEL_URL?: string;
};

const https = (host: string) => `https://${host}`;

function originFrom(env: SiteEnv): string {
  if (env.BETTER_AUTH_URL) return env.BETTER_AUTH_URL.replace(/\/+$/, "");
  const host = env.VERCEL_BRANCH_URL ?? env.VERCEL_URL;
  return host ? https(host) : "http://localhost:3000";
}

// A preview can be opened at its branch address or its deployment address.
function deploymentOriginsFrom(env: SiteEnv): string[] {
  return [env.VERCEL_BRANCH_URL, env.VERCEL_URL]
    .filter((host): host is string => Boolean(host))
    .map(https);
}

function siteEnv(): SiteEnv {
  return {
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
    VERCEL_BRANCH_URL: process.env.VERCEL_BRANCH_URL,
    VERCEL_URL: process.env.VERCEL_URL,
  };
}

function origin(): string {
  return originFrom(siteEnv());
}

function deploymentOrigins(): string[] {
  return deploymentOriginsFrom(siteEnv());
}

// "/john" -> "https://bedside.news/john"
function absolute(path: string): string {
  return `${origin()}${path.startsWith("/") ? path : `/${path}`}`;
}

// "https://bedside.news/john" -> "bedside.news/john", for display.
function display(path: string): string {
  return absolute(path).replace(/^https?:\/\//, "");
}

export const SiteUrl = {
  originFrom,
  deploymentOriginsFrom,
  origin,
  deploymentOrigins,
  absolute,
  display,
} as const;
