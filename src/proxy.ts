import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { getAuthConfig } from "@/lib/env";

/**
 * When APP_PASSWORD is set, every request needs a valid session.
 * Pages redirect to /login; anything else (e.g. a Server Action POST) gets 401.
 * Server Actions also check the session themselves (src/lib/auth/guard.ts).
 */
export function proxy(request: NextRequest) {
  let config;
  try {
    config = getAuthConfig();
  } catch {
    // Invalid env (e.g. production without a password). Let the page through so it can
    // explain what to fix. Still closed: reads, Server Actions and sign-in all parse env
    // and throw, so nothing can be read or changed until env is valid.
    return NextResponse.next();
  }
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
  // Everything except build assets, the sign-in page, public demo images, the health check,
  // and the demo reset endpoint (which returns 404 outside the demo backend).
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|login|demo/|api/health|api/demo/reset).*)"],
};
