import "server-only";
import { z } from "zod";
import { parseNotionId } from "@/lib/posts/notion-id";

const optionalString = z.string().trim().min(1).optional().catch(undefined);

const envSchema = z
  .object({
    NODE_ENV: z.string().optional(),
    /** "notion" reads your Notion database; "demo" uses built-in sample posts held in memory. */
    FEED_BACKEND: z.enum(["notion", "demo"]).default("notion"),
    NOTION_TOKEN: optionalString,
    /** The database's 32-character ID, or its whole Notion link (the ID is read from it). */
    NOTION_DATABASE_ID: optionalString.transform((value) => (value && parseNotionId(value)) ?? value),
    /** When set, every page and action requires signing in with this password. */
    APP_PASSWORD: optionalString,
    /** Random string (32+ characters) that signs session cookies. Required with APP_PASSWORD. */
    SESSION_SECRET: optionalString,
    /** "true" to run without a password in production (only for private networks). */
    DISABLE_AUTH: z
      .enum(["true", "false"])
      .optional()
      .transform((value) => value === "true"),
  })
  .superRefine((env, ctx) => {
    if (env.FEED_BACKEND === "notion") {
      for (const key of ["NOTION_TOKEN", "NOTION_DATABASE_ID"] as const) {
        if (!env[key]) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: `${key} is required when FEED_BACKEND=notion. Set it in .env.local, or set FEED_BACKEND=demo to try the app with sample posts.`,
          });
        }
      }
    }

    if (env.APP_PASSWORD && (env.SESSION_SECRET?.length ?? 0) < 32) {
      ctx.addIssue({
        code: "custom",
        path: ["SESSION_SECRET"],
        message:
          "SESSION_SECRET must be at least 32 characters when APP_PASSWORD is set. Generate one with: openssl rand -base64 32",
      });
    }

    const exposedInProduction =
      env.NODE_ENV === "production" &&
      env.FEED_BACKEND === "notion" &&
      !env.APP_PASSWORD &&
      !env.DISABLE_AUTH;
    if (exposedInProduction) {
      ctx.addIssue({
        code: "custom",
        path: ["APP_PASSWORD"],
        message:
          "APP_PASSWORD is required in production so strangers can't read or change your feed. Set APP_PASSWORD and SESSION_SECRET, or DISABLE_AUTH=true if the app is only reachable from a private network.",
      });
    }
  });

export type ServerEnv = z.infer<typeof envSchema>;

/**
 * Thrown when env is invalid. `issues` hold only our own messages and variable
 * names, never values, so pages can show them to explain what to fix.
 */
export class InvalidEnvironmentError extends Error {
  override readonly name = "InvalidEnvironmentError";

  constructor(readonly issues: string[], summary: string) {
    super(`Invalid environment:\n${summary}`);
  }
}

/**
 * Parse env lazily (at request time, not import time) so `next build`
 * works without secrets, e.g. inside a Docker build.
 */
export function getServerEnv(
  source: Record<string, string | undefined> = process.env,
): ServerEnv {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new InvalidEnvironmentError(
      result.error.issues.map((issue) =>
        issue.code === "custom" ? issue.message : `${issue.path.join(".")}: ${issue.message}`,
      ),
      z.prettifyError(result.error),
    );
  }
  return result.data;
}

export interface AuthConfig {
  password: string;
  secret: string;
}

/** The password settings, or null when sign-in is off (no APP_PASSWORD). */
export function getAuthConfig(source?: Record<string, string | undefined>): AuthConfig | null {
  const env = getServerEnv(source);
  if (!env.APP_PASSWORD || !env.SESSION_SECRET) return null;
  return { password: env.APP_PASSWORD, secret: env.SESSION_SECRET };
}
