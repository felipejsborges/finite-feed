import { APIErrorCode, APIResponseError, RequestTimeoutError } from "@notionhq/client";
import { describe, expect, it } from "vitest";
import { getServerEnv } from "@/lib/env";
import { describeLoadProblem, NO_DATA_SOURCE_CODE } from "../load-problem";

function notionError(code: APIErrorCode, message = "Notion error") {
  return new APIResponseError({
    code,
    status: 400,
    message,
    headers: new Headers(),
    rawBodyText: "{}",
    additional_data: undefined,
    request_id: undefined,
  });
}

function envError(source: Record<string, string>): unknown {
  try {
    getServerEnv(source);
  } catch (error) {
    return error;
  }
  throw new Error("expected invalid env");
}

describe("describeLoadProblem", () => {
  it("lists each invalid env variable, without values", () => {
    const problem = describeLoadProblem(
      envError({ FEED_BACKEND: "notion", APP_PASSWORD: "hunter2", SESSION_SECRET: "too-short" }),
    );
    expect(problem.kind).toBe("config");
    expect(problem.details).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^NOTION_TOKEN is required/),
        expect.stringMatching(/^NOTION_DATABASE_ID is required/),
        expect.stringMatching(/^SESSION_SECRET must be at least 32 characters/),
      ]),
    );
    expect(problem.details.join("\n")).not.toMatch(/hunter2|too-short/);
  });

  it("names the variable for built-in validation messages", () => {
    const problem = describeLoadProblem(envError({ FEED_BACKEND: "mysql" }));
    expect(problem.details[0]).toMatch(/^FEED_BACKEND: /);
    expect(problem.details[0]).not.toContain("mysql");
  });

  it("points to NOTION_TOKEN when Notion rejects the token", () => {
    const problem = describeLoadProblem(notionError(APIErrorCode.Unauthorized));
    expect(problem.kind).toBe("notion-token");
    expect(problem.details.join(" ")).toContain("NOTION_TOKEN");
  });

  it.each([APIErrorCode.ObjectNotFound, APIErrorCode.RestrictedResource, NO_DATA_SOURCE_CODE])(
    "explains how to share the database for %s",
    (code) => {
      const problem = describeLoadProblem(Object.assign(new Error("x"), { code }));
      expect(problem.kind).toBe("notion-access");
      expect(problem.details.join(" ")).toMatch(/NOTION_DATABASE_ID[\s\S]*Connections/);
    },
  );

  it("quotes Notion's message for a schema mismatch, truncated", () => {
    const short = describeLoadProblem(
      notionError(APIErrorCode.ValidationError, "Could not find property with name or id: Status"),
    );
    expect(short.kind).toBe("notion-schema");
    expect(short.details[0]).toBe("Notion says: Could not find property with name or id: Status");

    const long = describeLoadProblem(notionError(APIErrorCode.ValidationError, "x".repeat(500)));
    expect(long.details[0].length).toBeLessThan(230);
    expect(long.details[0].endsWith("…")).toBe(true);
  });

  it.each([
    ["rate limit", notionError(APIErrorCode.RateLimited)],
    ["outage", notionError(APIErrorCode.ServiceUnavailable)],
    ["timeout", new RequestTimeoutError()],
    ["network failure", new TypeError("fetch failed")],
  ])("asks to retry after a %s", (_, error) => {
    expect(describeLoadProblem(error).kind).toBe("notion-unavailable");
  });

  it.each([new Error("boom"), "a string", null, undefined])("falls back for %s", (error) => {
    expect(describeLoadProblem(error)).toMatchObject({ kind: "unknown", title: "Posts didn't load" });
  });
});
