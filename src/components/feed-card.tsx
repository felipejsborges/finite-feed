"use client";

import { useId, useRef, useState } from "react";
import { Paragraphs, PostLinks, PostMeta, PostTags, PostTitle } from "@/components/post-parts";
import { PostNote } from "@/components/post-note";
import { Button } from "@/components/ui/button";
import { useOverflows } from "@/components/use-overflows";
import { VerdictBar, type Choice } from "@/components/verdict-actions";
import type { Post } from "@/lib/posts/types";

interface FeedCardProps {
  post: Post;
  choices: Choice[];
  onChoose: (choice: Choice) => void;
}

/**
 * One post filling the space it is given, with the verdict buttons always in view.
 * Text that doesn't fit is cut off with a fade; "Show full text" hides the image
 * and lets the text scroll inside the card, so the page itself never scrolls.
 */
export function FeedCard({ post, choices, onChoose }: FeedCardProps) {
  const [expanded, setExpanded] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const overflows = useOverflows(bodyRef, !expanded);
  const titleId = `post-${post.id}-title`;
  const bodyId = useId();

  return (
    <article
      aria-labelledby={titleId}
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-card text-card-foreground duration-300 animate-in fade-in slide-in-from-right-4 motion-reduce:animate-none"
    >
      {post.imageUrl && !expanded ? (
        // Plain <img>: posts link images from any host, which next/image would need listed one by one.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.imageUrl}
          alt=""
          decoding="async"
          className="aspect-[1.91/1] max-h-[30dvh] w-full shrink-0 bg-muted object-cover"
        />
      ) : null}

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={bodyRef}
          id={bodyId}
          role={expanded ? "region" : undefined}
          aria-label={expanded ? "Full text" : undefined}
          tabIndex={expanded ? 0 : undefined}
          className={`flex min-h-0 flex-1 flex-col gap-3 p-5 pb-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset ${
            expanded ? "overflow-y-auto overscroll-contain" : "overflow-hidden"
          }`}
        >
          <PostMeta post={post} />
          <PostTitle post={post} id={titleId} />
          <PostLinks post={post} />
          {post.summary ? <Paragraphs text={post.summary} /> : null}
          <PostTags post={post} />
        </div>
        {overflows && !expanded ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-card to-transparent"
          />
        ) : null}
      </div>

      <div className="shrink-0 px-3 pb-2">
        <PostNote
          post={post}
          leading={
            overflows || expanded ? (
              <Button
                variant="ghost"
                size="sm"
                aria-expanded={expanded}
                aria-controls={bodyId}
                onClick={() => setExpanded((value) => !value)}
                className="text-primary aria-expanded:bg-transparent aria-expanded:text-primary"
              >
                {expanded ? "Show less" : "Show full text"}
              </Button>
            ) : null
          }
        />
      </div>

      <div className="shrink-0 border-t">
        <VerdictBar choices={choices} onChoose={onChoose} />
      </div>
    </article>
  );
}
