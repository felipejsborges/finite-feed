import { describe, expect, it } from "vitest";
import {
  createSessionToken,
  passwordMatches,
  safeNextPath,
  SESSION_MAX_AGE_SECONDS,
  verifySessionToken,
} from "../session";

const config = { password: "correct horse", secret: "s".repeat(32) };
const NOW = Date.UTC(2026, 11, 16);

describe("session tokens", () => {
  it("accepts a token it created", () => {
    expect(verifySessionToken(createSessionToken(config, NOW), config, NOW + 1000)).toBe(true);
  });

  it("rejects an expired token", () => {
    const token = createSessionToken(config, NOW);
    expect(verifySessionToken(token, config, NOW + SESSION_MAX_AGE_SECONDS * 1000)).toBe(false);
  });

  it("rejects a token whose expiry was edited", () => {
    const [version, expires, signature] = createSessionToken(config, NOW).split(".");
    const extended = `${version}.${Number(expires) + 1_000_000}.${signature}`;
    expect(verifySessionToken(extended, config, NOW)).toBe(false);
  });

  it("rejects tokens after the secret or the password changes", () => {
    const token = createSessionToken(config, NOW);
    expect(verifySessionToken(token, { ...config, secret: "t".repeat(32) }, NOW)).toBe(false);
    expect(verifySessionToken(token, { ...config, password: "new password" }, NOW)).toBe(false);
  });

  it.each([undefined, "", "garbage", "v1.123", "v2.9999999999999.abc", "v1.abc.def", "v1.1.2.3"])(
    "rejects malformed token %j",
    (token) => {
      expect(verifySessionToken(token, config, NOW)).toBe(false);
    },
  );
});

describe("passwordMatches", () => {
  it("matches only the exact password", () => {
    expect(passwordMatches("correct horse", config)).toBe(true);
    expect(passwordMatches("correct horse ", config)).toBe(false);
    expect(passwordMatches("", config)).toBe(false);
  });
});

describe("safeNextPath", () => {
  it.each([
    ["/library?filter=read", "/library?filter=read"],
    ["/", "/"],
    [undefined, "/"],
    ["https://evil.example", "/"],
    ["//evil.example", "/"],
    ["/\\evil.example", "/"],
    ["/\t/evil.example", "/"],
    ["/\n/evil.example", "/"],
    ["/library\\..", "/"],
    ["/login", "/"],
    ["/login?next=/library", "/"],
    ["library", "/"],
  ] as const)("%s → %s", (value, expected) => {
    expect(safeNextPath(value)).toBe(expected);
  });
});
