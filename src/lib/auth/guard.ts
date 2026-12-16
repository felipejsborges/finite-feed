import "server-only";
import { cookies } from "next/headers";
import { getAuthConfig } from "@/lib/env";
import { SESSION_COOKIE, verifySessionToken } from "./session";

/**
 * True when sign-in is off, or the request carries a valid session cookie.
 * Call it at the top of every Server Action: they are public POST endpoints,
 * and the proxy alone is not enough (a matcher change can silently skip them).
 */
export async function isAuthorized(): Promise<boolean> {
  const config = getAuthConfig();
  if (!config) return true;
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value, config);
}

/** True when sign-in is on and the request is signed in (shows "Sign out"). */
export async function isSignedIn(): Promise<boolean> {
  const config = getAuthConfig();
  if (!config) return false;
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value, config);
}
