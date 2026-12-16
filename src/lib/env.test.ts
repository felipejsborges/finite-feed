import { describe, expect, it } from "vitest";
import { getServerEnv } from "./env";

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
