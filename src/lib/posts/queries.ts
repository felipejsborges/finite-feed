import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getPostRepository } from "./repository";
import type { PostList, Verdict } from "./types";

/** Every cached read is tagged with this; Server Actions call updateTag(POSTS_TAG) after writes. */
export const POSTS_TAG = "posts";

/**
 * Callers must be request-time: call `await connection()` from "next/server"
 * in the component before calling these, so Notion is never read during `next build`.
 */
export async function getFeed(): Promise<PostList> {
  "use cache";
  cacheLife("minutes"); // new rows added in Notion show up within minutes
  cacheTag(POSTS_TAG);
  return getPostRepository().listUnread();
}

export async function getPostsByVerdict(verdict: Verdict): Promise<PostList> {
  "use cache";
  cacheLife("minutes");
  cacheTag(POSTS_TAG);
  return getPostRepository().listByVerdict(verdict);
}
