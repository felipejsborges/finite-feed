import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { getAuthConfig } from "@/lib/env";

/**
 * When APP_PASSWORD is set, every request needs a valid session.
 * Pages redirect to /login; anything else (e.g. a Server Action POST) gets 401.
 * Server Actions also check the session themselves (src/lib/auth/guard.ts).
 */
export function proxy(request: NextRequest) {
  // Throws on invalid env (e.g. production without a password): fail closed with a 500.
  const config = getAuthConfig();
  if (!config) return NextResponse.next();

  if (verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value, config)) {
    return NextResponse.next();
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    return new NextResponse(null, { status: 401 });
  }

  const loginUrl = new URL("/login", request.url);
  const { pathname, search } = request.nextUrl;
  if (pathname !== "/" || search) loginUrl.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Everything except build assets, the sign-in page, public demo images,
  // and the demo reset endpoint (which returns 404 outside the demo backend).
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|login|demo/|api/demo/reset).*)"],
};
