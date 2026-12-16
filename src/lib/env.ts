import "server-only";
import { z } from "zod";

const envSchema = z
  .object({
    /** "notion" reads your Notion database; "demo" uses built-in sample posts held in memory. */
    FEED_BACKEND: z.enum(["notion", "demo"]).default("notion"),
    NOTION_TOKEN: z.string().trim().min(1).optional(),
    /** The database ID from its Notion URL (the 32-character hex string). */
    NOTION_DATABASE_ID: z.string().trim().min(1).optional(),
  })
  .superRefine((env, ctx) => {
    if (env.FEED_BACKEND !== "notion") return;
    for (const key of ["NOTION_TOKEN", "NOTION_DATABASE_ID"] as const) {
      if (!env[key]) {
        ctx.addIssue({
          code: "custom",
          path: [key],
          message: `${key} is required when FEED_BACKEND=notion. Set it in .env.local, or set FEED_BACKEND=demo to try the app with sample posts.`,
        });
      }
    }
  });

export type ServerEnv = z.infer<typeof envSchema>;

/**
 * Parse env lazily (at request time, not import time) so `next build`
 * works without secrets, e.g. inside a Docker build.
 */
export function getServerEnv(
  source: Record<string, string | undefined> = process.env,
): ServerEnv {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
