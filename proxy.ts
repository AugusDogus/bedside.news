import { NextResponse, type NextRequest } from "next/server";
import { Access } from "@/lib/access";

const ENTER_PATH = "/enter";

export function proxy(request: NextRequest) {
  const role = Access.roleFromToken(
    request.cookies.get(Access.cookieName)?.value,
  );
  const isEnterPage = request.nextUrl.pathname === ENTER_PATH;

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
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|opengraph-image|twitter-image).*)",
  ],
};
