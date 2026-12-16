import { connection } from "next/server";
import { Suspense } from "react";
import { Feed } from "@/components/feed";
import { Skeleton } from "@/components/ui/skeleton";
import { getFeed } from "@/lib/posts/queries";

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
  const { posts, hasMore } = await getFeed();
  return <Feed posts={posts} hasMore={hasMore} />;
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
