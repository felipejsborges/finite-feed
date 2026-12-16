"use client";

import Link from "next/link";
import { PostCard } from "@/components/post-card";
import { Button } from "@/components/ui/button";
import { useVerdictList, VerdictBar, type Choice } from "@/components/verdict-actions";
import { LIBRARY_FILTERS, reviewedLabel } from "@/lib/posts/format";
import { VERDICTS, type Post, type Verdict } from "@/lib/posts/types";

const EMPTY_COPY: Record<Verdict, { title: string; body: string }> = {
  liked: { title: "No liked posts yet.", body: "Posts you like in the feed are kept here." },
  disliked: { title: "No disliked posts.", body: "Posts you dislike in the feed are kept here." },
  read: { title: "Nothing marked as read yet.", body: "Posts you mark as read in the feed are kept here." },
};

/** In the Library, a post can take either other verdict or go back to the feed. */
function choicesFor(filter: Verdict): Choice[] {
  return [...VERDICTS.filter((verdict) => verdict !== filter), null];
}

interface LibraryListProps {
  filter: Verdict;
  posts: Post[];
  hasMore: boolean;
}

export function LibraryList({ filter, posts, hasMore }: LibraryListProps) {
  const { visiblePosts, decide } = useVerdictList(posts);
  const label = LIBRARY_FILTERS.find((item) => item.verdict === filter)?.label ?? filter;

  if (visiblePosts.length === 0) {
    const copy = EMPTY_COPY[filter];
    return (
      <section aria-labelledby="library-empty-title" className="pt-2">
        <h2 id="library-empty-title" className="text-xl font-bold tracking-tight">
          {copy.title}
        </h2>
        <p className="mt-2 font-reading text-[1.0625rem] leading-[1.65] text-muted-foreground">
          {copy.body}
        </p>
        <Button asChild variant="outline" size="lg" className="mt-6">
          <Link href="/">Go to the feed</Link>
        </Button>
      </section>
    );
  }

  return (
    <>
      <ol aria-label={`${label} posts`} className="flex flex-col gap-4">
        {visiblePosts.map((post) => (
          <li key={post.id}>
            <PostCard
              post={post}
              variant="compact"
              note={reviewedLabel(post)}
              actions={
                <VerdictBar choices={choicesFor(filter)} onChoose={(choice) => decide(post, choice)} />
              }
            />
          </li>
        ))}
      </ol>
      {hasMore ? (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Showing the {visiblePosts.length} most recent.
        </p>
      ) : null}
    </>
  );
}
