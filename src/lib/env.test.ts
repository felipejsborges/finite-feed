import { describe, expect, it } from "vitest";
import { getAuthConfig, getServerEnv } from "./env";

describe("getServerEnv", () => {
  it("defaults to the notion backend and requires its credentials", () => {
    expect(() => getServerEnv({})).toThrow(/NOTION_TOKEN is required/);
  });

  it("accepts a complete notion config", () => {
    expect(getServerEnv({ NOTION_TOKEN: "secret", NOTION_DATABASE_ID: "abc" })).toMatchObject({
      FEED_BACKEND: "notion",
    });
  });

  it("needs nothing else for the demo backend", () => {
    expect(getServerEnv({ FEED_BACKEND: "demo" }).FEED_BACKEND).toBe("demo");
  });

  it("rejects unknown backends", () => {
    expect(() => getServerEnv({ FEED_BACKEND: "mysql" })).toThrow(/Invalid environment/);
  });
});

describe("auth settings", () => {
  const notion = { NOTION_TOKEN: "secret", NOTION_DATABASE_ID: "abc" };
  const secret = "x".repeat(32);

  it("is off without APP_PASSWORD", () => {
    expect(getAuthConfig({ FEED_BACKEND: "demo" })).toBeNull();
  });

  it("is on with APP_PASSWORD and a long SESSION_SECRET", () => {
    expect(getAuthConfig({ FEED_BACKEND: "demo", APP_PASSWORD: "pw", SESSION_SECRET: secret })).toEqual({
      password: "pw",
      secret,
    });
  });

  it("requires a SESSION_SECRET of 32+ characters with APP_PASSWORD", () => {
    expect(() => getAuthConfig({ FEED_BACKEND: "demo", APP_PASSWORD: "pw", SESSION_SECRET: "short" })).toThrow(
      /SESSION_SECRET must be at least 32 characters/,
    );
  });

  it("refuses to run the notion backend in production without a password", () => {
    expect(() => getServerEnv({ ...notion, NODE_ENV: "production" })).toThrow(/APP_PASSWORD is required in production/);
  });

  it("allows production without a password only when DISABLE_AUTH=true", () => {
    expect(getAuthConfig({ ...notion, NODE_ENV: "production", DISABLE_AUTH: "true" })).toBeNull();
  });

  it("treats empty values as unset", () => {
    expect(() => getServerEnv({ NOTION_TOKEN: "", NOTION_DATABASE_ID: "abc" })).toThrow(/NOTION_TOKEN is required/);
  });
});

describe("NOTION_DATABASE_ID", () => {
  const id = "0123456789abcdef0123456789abcdef";

  it("reads the ID from a pasted Notion link", () => {
    const env = getServerEnv({
      NOTION_TOKEN: "secret",
      NOTION_DATABASE_ID: `https://www.notion.so/acme/${id}?v=fedcba9876543210fedcba9876543210`,
    });
    expect(env.NOTION_DATABASE_ID).toBe(id);
  });

  it("keeps a value without an ID as is, so Notion's answer explains it", () => {
    expect(getServerEnv({ NOTION_TOKEN: "secret", NOTION_DATABASE_ID: "abc" }).NOTION_DATABASE_ID).toBe("abc");
  });
});
