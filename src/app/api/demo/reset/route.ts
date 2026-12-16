import { revalidateTag } from "next/cache";
import { getServerEnv } from "@/lib/env";
import { POSTS_TAG } from "@/lib/posts/queries";
import { resetDemoPosts } from "@/lib/posts/repository";

function isDemoBackend(): boolean {
  try {
    return getServerEnv().FEED_BACKEND === "demo";
  } catch {
    return false;
  }
}

/** Demo backend only: restore the sample posts. E2E tests call this before each test. */
export async function POST() {
  if (!isDemoBackend() || !resetDemoPosts()) return new Response(null, { status: 404 });
  revalidateTag(POSTS_TAG, { expire: 0 });
  return new Response(null, { status: 204 });
}
