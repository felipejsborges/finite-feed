import { APIErrorCode, ClientErrorCode } from "@notionhq/client";

/** Code on the error NotionPostRepository throws when it cannot find the database's data source. */
export const NO_DATA_SOURCE_CODE = "finite_feed_no_data_source";

export type LoadProblemKind =
  | "config"
  | "notion-token"
  | "notion-access"
  | "notion-schema"
  | "notion-unavailable"
  | "unknown";

export interface LoadProblem {
  kind: LoadProblemKind;
  title: string;
  /** What went wrong and how to fix it. Safe to show: never holds secret values. */
  details: string[];
}

const UNAVAILABLE_CODES: ReadonlySet<string> = new Set([
  APIErrorCode.RateLimited,
  APIErrorCode.InternalServerError,
  APIErrorCode.ServiceOverload,
  APIErrorCode.ServiceUnavailable,
  APIErrorCode.GatewayTimeout,
  APIErrorCode.ConflictError,
  ClientErrorCode.RequestTimeout,
  ClientErrorCode.ResponseError,
]);

const ACCESS_CODES: ReadonlySet<string> = new Set([
  APIErrorCode.ObjectNotFound,
  APIErrorCode.RestrictedResource,
  NO_DATA_SOURCE_CODE,
]);

const MAX_NOTION_MESSAGE = 200;

/**
 * Explain why posts could not load. Runs on the server: in production, Next.js
 * hides error messages from the browser, so the explanation is built here.
 * Duck-typed on `name` and `code`, because class identity is not reliable across
 * Next.js bundles and cache boundaries.
 */
export function describeLoadProblem(error: unknown): LoadProblem {
  const { name, code, message, issues } = readError(error);

  if (name === "InvalidEnvironmentError" && issues) {
    return {
      kind: "config",
      title: "Finish setting up the app",
      details: [...issues, "Change the environment variables, then restart the app."],
    };
  }

  if (code === APIErrorCode.Unauthorized) {
    return {
      kind: "notion-token",
      title: "Notion didn't accept the token",
      details: [
        "Check NOTION_TOKEN: it should be the Internal Integration Secret from your Notion integration's settings.",
        "Change it, then restart the app.",
      ],
    };
  }

  if (code && ACCESS_CODES.has(code)) {
    return {
      kind: "notion-access",
      title: "Can't open your Notion database",
      details: [
        "Check that NOTION_DATABASE_ID is the ID in your database's link.",
        "In Notion, open the database, choose ••• → Connections, and add your integration.",
      ],
    };
  }

  if (code === APIErrorCode.ValidationError) {
    return {
      kind: "notion-schema",
      title: "Your Notion database is missing expected properties",
      details: [
        `Notion says: ${truncate(message ?? "the request didn't match the database.")}`,
        "Compare the database's properties with docs/notion-setup.md. Names and types must match.",
      ],
    };
  }

  if ((code && UNAVAILABLE_CODES.has(code)) || isNetworkFailure(name, message)) {
    return {
      kind: "notion-unavailable",
      title: "Notion isn't responding",
      details: ["Notion is busy or out of reach right now. Try again in a minute."],
    };
  }

  return {
    kind: "unknown",
    title: "Posts didn't load",
    details: ["Something unexpected went wrong. Try again. If it keeps happening, the server log has the details."],
  };
}

function readError(error: unknown): {
  name?: string;
  code?: string;
  message?: string;
  issues?: string[];
} {
  if (typeof error !== "object" || error === null) return {};
  const { name, code, message, issues } = error as Record<string, unknown>;
  return {
    name: typeof name === "string" ? name : undefined,
    code: typeof code === "string" ? code : undefined,
    message: typeof message === "string" ? message : undefined,
    issues:
      Array.isArray(issues) && issues.every((issue) => typeof issue === "string") ? issues : undefined,
  };
}

/** `fetch` rejects with "TypeError: fetch failed" when DNS, TLS or the connection fails. */
function isNetworkFailure(name?: string, message?: string): boolean {
  return name === "TypeError" && message === "fetch failed";
}

function truncate(text: string): string {
  return text.length > MAX_NOTION_MESSAGE ? `${text.slice(0, MAX_NOTION_MESSAGE - 1)}…` : text;
}
