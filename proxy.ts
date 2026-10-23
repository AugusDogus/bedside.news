import { NextResponse, type NextRequest } from "next/server";
import { Access } from "@/lib/access";

const ENTER_PATH = "/enter";

export function proxy(request: NextRequest) {
  const hasAccess = Access.isTokenValid(
    request.cookies.get(Access.cookieName)?.value,
  );
  const isEnterPage = request.nextUrl.pathname === ENTER_PATH;

  if (!hasAccess && !isEnterPage) {
    return NextResponse.redirect(new URL(ENTER_PATH, request.url));
  }
  if (hasAccess && isEnterPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
