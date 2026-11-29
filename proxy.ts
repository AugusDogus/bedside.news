import { NextResponse, type NextRequest } from "next/server";
import { Access } from "@/lib/access";

const ENTER_PATH = "/enter";

// Reachable without the site password. Carriers reviewing the SMS registration
// need the privacy policy, terms and opt-in screenshot; Telnyx posts to the
// webhook, which authenticates by signature instead. None mention his health.
const PUBLIC_PATHS = new Set([
  "/privacy",
  "/terms",
  "/sms-opt-in.png",
  "/api/telnyx/webhook",
  // Browsers fetch these without the site cookie when installing the app or
  // registering the push service worker. They contain nothing private.
  "/manifest.webmanifest",
  "/sw.js",
  "/apple-touch-icon.png",
  // Account pages: people who run a page sign in with Better Auth, not the site password.
  "/login",
  "/signup",
  "/pages",
  "/new",
]);
// /api/posts and /api/pin authenticate with their own API key (lib/posts-api.ts).
const PUBLIC_PREFIXES = ["/icons/", "/api/posts", "/api/pin", "/api/auth/"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (
    PUBLIC_PATHS.has(pathname) ||
    PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))
  ) {
    return NextResponse.next();
  }

  const role = Access.roleFromToken(
    request.cookies.get(Access.cookieName)?.value,
  );
  const isEnterPage = pathname === ENTER_PATH;

  if (role === null && !isEnterPage) {
    return NextResponse.redirect(new URL(ENTER_PATH, request.url));
  }
  // Viewers may still open the enter page to switch to the posting password.
  if (role === "poster" && isEnterPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    // _vercel: Vercel Web Analytics script and page-view beacons.
    "/((?!_next/static|_next/image|_vercel|favicon.ico|icon.svg|opengraph-image|twitter-image).*)",
  ],
};
