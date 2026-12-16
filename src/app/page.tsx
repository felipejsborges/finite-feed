import { connection } from "next/server";
import { Suspense } from "react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getFeed } from "@/lib/posts/queries";

/**
 * Base feed: proves the data path end to end (Notion or demo → cached query → page).
 * Milestone 1 in docs/roadmap.md replaces this with the real post card and actions.
 */
export default function FeedPage() {
  return (
    <>
      <h1 className="sr-only">Feed</h1>
      <Suspense fallback={<FeedSkeleton />}>
        <Feed />
      </Suspense>
    </>
  );
}

async function Feed() {
  await connection(); // read data at request time, never during `next build`
  const { posts } = await getFeed();

  if (posts.length === 0) {
    return (
      <p className="py-16 text-center text-muted-foreground">
        You&apos;re all caught up. Nothing left to read.
      </p>
    );
  }

  return (
    <ol className="flex flex-col gap-4" aria-label="Posts">
      {posts.map((post) => (
        <li key={post.id}>
          <Card>
            <CardHeader>
              <CardTitle>{post.title}</CardTitle>
              {post.summary ? <CardDescription>{post.summary}</CardDescription> : null}
            </CardHeader>
          </Card>
        </li>
      ))}
    </ol>
  );
}

function FeedSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading posts">
      {[0, 1, 2].map((key) => (
        <Skeleton key={key} className="h-28 w-full" />
      ))}
    </div>
  );
}
