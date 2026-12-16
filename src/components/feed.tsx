"use client";

import Link from "next/link";
import { useState } from "react";
import { Countdown } from "@/components/countdown";
import { FeedCard } from "@/components/feed-card";
import { Button } from "@/components/ui/button";
import { useVerdictList, type Choice } from "@/components/verdict-actions";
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

  // One post at a time: the next appears only after this one gets a verdict.
  const current = visiblePosts[0];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Countdown remaining={visiblePosts.length} total={total} hasMore={hasMore} />

      {current ? (
        // key: a fresh card (collapsed, scrolled to the top) for every post
        <FeedCard
          key={current.id}
          post={current}
          choices={FEED_CHOICES}
          onChoose={(choice) => decide(current, choice)}
        />
      ) : (
        <CaughtUp />
      )}
    </div>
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
