import { headers } from "next/headers";

// The address a request came from, for rate limits.
//
// It trusts the first entry of x-forwarded-for, which Vercel sets to the real
// client address and doesn't let clients forge. If you self-host, put a proxy
// in front that overwrites x-forwarded-for (not appends to it), or change this
// file to read whatever header your proxy sets. Otherwise anyone can send their
// own x-forwarded-for and get a fresh rate limit on every request.
//
// IPv6 addresses are grouped by /64: one home or phone usually gets a whole
// /64, so counting single addresses would let one person rotate through
// billions of them.

const HEXTET = /^[0-9a-f]{1,4}$/;

// The eight 16-bit groups of an IPv6 address, or null if it isn't one.
function hextets(address: string): string[] | null {
  const parts = address.split("::");
  if (parts.length > 2) return null;
  const head = parts[0] === "" ? [] : parts[0].split(":");
  const tail = parts.length === 2 && parts[1] !== "" ? parts[1].split(":") : [];
  const missing = 8 - head.length - tail.length;
  if (parts.length === 1 ? missing !== 0 : missing < 1) return null;
  const all = [...head, ...Array<string>(missing).fill("0"), ...tail];
  return all.every((h) => HEXTET.test(h)) ? all : null;
}

function group(raw: string): string {
  const address = raw.trim().toLowerCase().replace(/%.*$/, "");
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(address);
  if (mapped) return mapped[1];
  if (!address.includes(":")) return address;
  const groups = hextets(address);
  if (groups === null) return address;
  const network = groups.slice(0, 4).map((h) => h.replace(/^0+(?=.)/, ""));
  return `${network.join(":")}::/64`;
}

// The rate-limit key for an x-forwarded-for header value.
function fromForwardedFor(value: string | null): string {
  const first = value?.split(",")[0]?.trim();
  return first ? group(first) : "unknown";
}

// The current request's rate-limit key. Only call during a request.
async function current(): Promise<string> {
  return fromForwardedFor((await headers()).get("x-forwarded-for"));
}

export const ClientIp = { fromForwardedFor, current } as const;
