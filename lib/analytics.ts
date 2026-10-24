import "server-only";
import { track } from "@vercel/analytics/server";
import { headers } from "next/headers";
import { after } from "next/server";

// Server-side Vercel Web Analytics custom events (Pro plan; max 2 properties).
// Only the headers needed for visitor counting are forwarded: the SDK would
// otherwise send the full cookie header, including the site sign-in cookie.
type EventProps = Record<string, string | boolean>;

export async function trackServerEvent(
  name: string,
  props: EventProps,
): Promise<void> {
  const incoming = await headers();
  const forwarded: Record<string, string> = {};
  for (const key of ["user-agent", "x-forwarded-for", "referer"]) {
    const value = incoming.get(key);
    if (value) forwarded[key] = value;
  }
  // After the response, so analytics never slows down or breaks the action.
  after(async () => {
    try {
      await track(name, props, { headers: forwarded });
    } catch (error) {
      console.warn(`Analytics event "${name}" was not recorded`, error);
    }
  });
}
