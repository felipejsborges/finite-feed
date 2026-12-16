"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuthConfig } from "@/lib/env";
import { FailureLimiter } from "./rate-limit";
import {
  createSessionToken,
  passwordMatches,
  safeNextPath,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
} from "./session";

const WINDOW_MS = 15 * 60 * 1000;
const ALL_CLIENTS = "*";

// One limiter per server process, shared through globalThis (see CLAUDE.md, Gotchas).
const globalForAuth = globalThis as typeof globalThis & {
  __finiteFeedLoginLimiter?: { perClient: FailureLimiter; overall: FailureLimiter };
};
const limiter = (globalForAuth.__finiteFeedLoginLimiter ??= {
  perClient: new FailureLimiter(10, WINDOW_MS), // per IP address
  overall: new FailureLimiter(100, WINDOW_MS), // across all addresses
});

/** The client's address as reported by the reverse proxy in front of the app. */
function clientAddress(requestHeaders: Headers): string {
  const forwarded = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || requestHeaders.get("x-real-ip") || "unknown";
}

export interface SignInState {
  error: string | null;
}

export async function signIn(_previous: SignInState, formData: FormData): Promise<SignInState> {
  const config = getAuthConfig();
  if (!config) redirect("/");

  const client = clientAddress(await headers());
  const waitMs = Math.max(limiter.perClient.retryAfterMs(client), limiter.overall.retryAfterMs(ALL_CLIENTS));
  if (waitMs > 0) {
    const minutes = Math.ceil(waitMs / 60_000);
    return { error: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` };
  }

  const password = formData.get("password");
  if (typeof password !== "string" || !passwordMatches(password, config)) {
    limiter.perClient.recordFailure(client);
    limiter.overall.recordFailure(ALL_CLIENTS);
    return { error: "Wrong password." };
  }

  limiter.perClient.clear(client);
  (await cookies()).set(SESSION_COOKIE, createSessionToken(config), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  redirect(safeNextPath(formData.get("next")));
}

export async function signOut(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
