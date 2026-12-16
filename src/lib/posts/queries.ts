import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { describeLoadProblem, type LoadProblem } from "./load-problem";
import { getPostRepository } from "./repository";
import type { PostList, PostRepository, Verdict } from "./types";

/** Every cached read is tagged with this; Server Actions call updateTag(POSTS_TAG) after writes. */
export const POSTS_TAG = "posts";

export type Loaded = { ok: true; value: PostList } | { ok: false; problem: LoadProblem };

/**
 * Posts without a verdict, newest first; or why they couldn't load.
 * Callers must be request-time: call `await connection()` from "next/server"
 * in the component first, so Notion is never read during `next build`.
 */
export function loadFeed(): Promise<Loaded> {
  return loadOrExplain(getFeed, (repo) => repo.listUnread());
}

/** Posts with this verdict, most recently reviewed first; or why they couldn't load. Request-time only. */
export function loadPostsByVerdict(verdict: Verdict): Promise<Loaded> {
  return loadOrExplain(
    () => getPostsByVerdict(verdict),
    (repo) => repo.listByVerdict(verdict),
  );
}

async function getFeed(): Promise<PostList> {
  "use cache";
  cacheLife("minutes"); // new rows added in Notion show up within minutes
  cacheTag(POSTS_TAG);
  return getPostRepository().listUnread();
}

async function getPostsByVerdict(verdict: Verdict): Promise<PostList> {
  "use cache";
  cacheLife("minutes");
  cacheTag(POSTS_TAG);
  return getPostRepository().listByVerdict(verdict);
}

/**
 * Errors thrown inside `'use cache'` reach the caller redacted (only a digest),
 * and failures must not be cached. So on failure, read once more without the
 * cache: that either recovers from a blip or throws the real error to explain.
 */
async function loadOrExplain(
  cached: () => Promise<PostList>,
  uncached: (repo: PostRepository) => Promise<PostList>,
): Promise<Loaded> {
  try {
    return { ok: true, value: await cached() };
  } catch {
    try {
      return { ok: true, value: await uncached(getPostRepository()) };
    } catch (error) {
      console.error("[finite-feed] Posts didn't load:", error);
      return { ok: false, problem: describeLoadProblem(error) };
    }
  }
}
