import { connection } from "next/server";
import { Suspense } from "react";
import { Feed } from "@/components/feed";
import { LoadProblemNotice } from "@/components/load-problem-notice";
import { Skeleton } from "@/components/ui/skeleton";
import { loadFeed } from "@/lib/posts/queries";

export default function FeedPage() {
  return (
    <>
      <h1 className="sr-only">Feed</h1>
      <Suspense fallback={<FeedSkeleton />}>
        <FeedData />
      </Suspense>
    </>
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
    <div aria-busy="true" aria-label="Loading posts" className="flex flex-col gap-5">
      <Skeleton className="h-16 w-32" />
      <Skeleton className="h-1.5 w-full" />
      {[0, 1].map((key) => (
        <Skeleton key={key} className="h-72 w-full rounded-xl" />
      ))}
    </div>
  );
}
