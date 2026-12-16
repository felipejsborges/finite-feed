"use client";

import Link from "next/link";
import { useState } from "react";
import { Countdown } from "@/components/countdown";
import { PostCard } from "@/components/post-card";
import { Button } from "@/components/ui/button";
import { useVerdictList, VerdictBar, type Choice } from "@/components/verdict-actions";
import type { Post } from "@/lib/posts/types";

const FEED_CHOICES: Choice[] = ["liked", "disliked", "read"];

interface FeedProps {
  posts: Post[];
  hasMore: boolean;
}

export function Feed({ posts, hasMore }: FeedProps) {
  const { visiblePosts, decide } = useVerdictList(posts);
  // The meter counts against the feed as it was when the page opened, growing if new posts arrive.
  const [openingCount] = useState(posts.length);
  const total = Math.max(openingCount, posts.length);

  return (
    <>
      <Countdown remaining={visiblePosts.length} total={total} hasMore={hasMore} />

      {visiblePosts.length === 0 ? (
        <CaughtUp />
      ) : (
        <ol aria-label="Posts" className="flex flex-col gap-5">
          {visiblePosts.map((post) => (
            <li key={post.id}>
              <PostCard
                post={post}
                actions={
                  <VerdictBar choices={FEED_CHOICES} onChoose={(choice) => decide(post, choice)} />
                }
              />
            </li>
          ))}
        </ol>
      )}

      {hasMore && visiblePosts.length > 0 ? (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Showing the newest {posts.length}. Older posts appear as you clear these.
        </p>
      ) : null}
    </>
  );
}

function CaughtUp() {
  return (
    <section aria-labelledby="caught-up-title" className="pt-4">
      <h2 id="caught-up-title" className="text-2xl font-bold tracking-tight">
        You&apos;re done for now.
      </h2>
      <p className="mt-2 font-reading text-[1.0625rem] leading-[1.65] text-muted-foreground">
        New posts show up here when they&apos;re added to your feed.
      </p>
      <ul className="mt-6 flex flex-wrap gap-3">
        <li>
          <Button asChild variant="outline" size="lg">
            <Link href="/library?filter=liked">See liked posts</Link>
          </Button>
        </li>
        <li>
          <Button asChild variant="outline" size="lg">
            <Link href="/library?filter=read">See read posts</Link>
          </Button>
        </li>
      </ul>
    </section>
  );
}
