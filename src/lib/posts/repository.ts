import "server-only";
import { Client } from "@notionhq/client";
import { getServerEnv } from "@/lib/env";
import { DemoPostRepository } from "./demo-repository";
import { NotionPostRepository } from "./notion-repository";
import { NOTION_API_VERSION } from "./notion-schema";
import type { PostRepository } from "./types";

// Keep one instance per server process (and across dev hot reloads),
// so demo state and the resolved Notion data source ID persist.
const globalForRepo = globalThis as typeof globalThis & {
  __finiteFeedRepository?: PostRepository;
};

export function getPostRepository(): PostRepository {
  if (globalForRepo.__finiteFeedRepository) return globalForRepo.__finiteFeedRepository;

  const env = getServerEnv();
  const repository =
    env.FEED_BACKEND === "demo"
      ? new DemoPostRepository()
      : new NotionPostRepository(
          new Client({ auth: env.NOTION_TOKEN, notionVersion: NOTION_API_VERSION }),
          // getServerEnv guarantees both are set for the notion backend.
          env.NOTION_DATABASE_ID!,
        );

  globalForRepo.__finiteFeedRepository = repository;
  return repository;
}

/**
 * Demo backend only: restore the sample posts. Returns false for other backends.
 * Duck-typed on purpose: route handlers and pages are bundled separately, so
 * `instanceof DemoPostRepository` fails for the instance shared through globalThis.
 */
export function resetDemoPosts(): boolean {
  const repository: PostRepository & { reset?: unknown } = getPostRepository();
  if (typeof repository.reset !== "function") return false;
  repository.reset();
  return true;
}
