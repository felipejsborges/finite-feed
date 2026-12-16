import { createHmac, timingSafeEqual } from "node:crypto";
import type { AuthConfig } from "@/lib/env";

export const SESSION_COOKIE = "finite_feed_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

const VERSION = "v1";

/**
 * The signing key depends on both SESSION_SECRET and APP_PASSWORD, so changing
 * either one signs everybody out. Without the secret, a stolen cookie can't be
 * used to guess the password offline.
 */
function signingKey(config: AuthConfig): Buffer {
  return createHmac("sha256", config.secret)
    .update(`finite-feed/session/${VERSION}\0${config.password}`)
    .digest();
}

function sign(payload: string, config: AuthConfig): string {
  return createHmac("sha256", signingKey(config)).update(payload).digest("base64url");
}

function safeEqual(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b);
}

/** A stateless token: "v1.<expiresAtMs>.<signature>". */
export function createSessionToken(config: AuthConfig, now: number = Date.now()): string {
  const payload = `${VERSION}.${now + SESSION_MAX_AGE_SECONDS * 1000}`;
  return `${payload}.${sign(payload, config)}`;
}

export function verifySessionToken(
  token: string | undefined,
  config: AuthConfig,
  now: number = Date.now(),
): boolean {
  if (!token) return false;
  const [version, expiresAt, signature, ...rest] = token.split(".");
  if (version !== VERSION || !expiresAt || !signature || rest.length > 0) return false;

  const expires = Number(expiresAt);
  if (!Number.isSafeInteger(expires) || expires <= now) return false;

  const expected = Buffer.from(sign(`${version}.${expiresAt}`, config));
  return safeEqual(Buffer.from(signature), expected);
}

/** Constant-time password check (hashing first makes both sides the same length). */
export function passwordMatches(input: string, config: AuthConfig): boolean {
  const digest = (value: string) => createHmac("sha256", config.secret).update(value).digest();
  return safeEqual(digest(input), digest(config.password));
}

/** Where to go after signing in: only same-site paths, never back to /login. */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  // Browsers strip tabs and newlines and read backslashes as "/", which can turn "/<tab>/evil.example"
  // into the protocol-relative "//evil.example": reject control characters and backslashes anywhere.
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return "/";
  if (value.startsWith("//")) return "/"; // protocol-relative: another site
  if (value === "/login" || value.startsWith("/login?") || value.startsWith("/login/")) return "/";
  return value;
}
