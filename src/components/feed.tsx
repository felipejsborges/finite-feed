"use client";

import { BookCheckIcon, ThumbsDownIcon, ThumbsUpIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { Countdown } from "@/components/countdown";
import { PostCard } from "@/components/post-card";
import { Button } from "@/components/ui/button";
import { setVerdict, type ActionResult } from "@/lib/posts/actions";
import { VERDICT_COPY } from "@/lib/posts/format";
import type { Post, Verdict } from "@/lib/posts/types";

const VERDICT_BUTTONS: Array<{ verdict: Verdict; Icon: LucideIcon }> = [
  { verdict: "liked", Icon: ThumbsUpIcon },
  { verdict: "disliked", Icon: ThumbsDownIcon },
  { verdict: "read", Icon: BookCheckIcon },
];

const OFFLINE_ERROR = "Couldn't reach the server. Check your connection and try again.";

async function callSetVerdict(postId: string, verdict: Verdict | null): Promise<ActionResult> {
  try {
    return await setVerdict({ postId, verdict });
  } catch {
    return { ok: false, error: OFFLINE_ERROR };
  }
}

interface FeedProps {
  posts: Post[];
  hasMore: boolean;
}

export function Feed({ posts, hasMore }: FeedProps) {
  const [, startTransition] = useTransition();
  const [visiblePosts, hidePost] = useOptimistic(posts, (current, postId: string) =>
    current.filter((post) => post.id !== postId),
  );
  // The meter counts against the feed as it was when the page opened, growing if new posts arrive.
  const [openingCount] = useState(posts.length);
  const total = Math.max(openingCount, posts.length);

  function decide(post: Post, verdict: Verdict) {
    startTransition(async () => {
      hidePost(post.id);
      const result = await callSetVerdict(post.id, verdict);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast(VERDICT_COPY[verdict].done, {
        description: post.title,
        action: { label: "Undo", onClick: () => undo(post) },
      });
    });
  }

  function undo(post: Post) {
    startTransition(async () => {
      const result = await callSetVerdict(post.id, null);
      if (!result.ok) toast.error(result.error);
    });
  }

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
                  <div className="grid grid-cols-3 divide-x">
                    {VERDICT_BUTTONS.map(({ verdict, Icon }) => (
                      <Button
                        key={verdict}
                        variant="ghost"
                        onClick={() => decide(post, verdict)}
                        className="h-16 flex-col gap-1.5 rounded-none [&_svg]:text-primary"
                      >
                        <Icon />
                        {VERDICT_COPY[verdict].action}
                      </Button>
                    ))}
                  </div>
                }
              />
            </li>
          ))}
        </ol>
      )}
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
