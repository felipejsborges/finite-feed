import { connection } from "next/server";
import { Suspense } from "react";
import { Feed } from "@/components/feed";
import { LoadProblemNotice } from "@/components/load-problem-notice";
import { Skeleton } from "@/components/ui/skeleton";
import { loadFeed } from "@/lib/posts/queries";

export default function FeedPage() {
  return (
    // Exactly the screen below the header: one post at a time, no page scroll.
    <div className="flex h-[calc(100dvh-var(--header-h))] flex-col pt-4 pb-4">
      <h1 className="sr-only">Feed</h1>
      <Suspense fallback={<FeedSkeleton />}>
        <FeedData />
      </Suspense>
    </div>
  );
}

async function FeedData() {
  await connection(); // read data at request time, never during `next build`
  const feed = await loadFeed();
  if (!feed.ok) return <LoadProblemNotice problem={feed.problem} retryHref="/" />;
  return <Feed posts={feed.value.posts} hasMore={feed.value.hasMore} />;
}

function FeedSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading posts" className="flex min-h-0 flex-1 flex-col gap-3">
      <Skeleton className="h-12 w-28" />
      <Skeleton className="h-1.5 w-full" />
      <Skeleton className="mt-2 min-h-0 w-full flex-1 rounded-xl" />
    </div>
  );
}
