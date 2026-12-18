"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { LinkedText, PostLinks, PostMeta, PostTags, PostTitle, READING_TEXT } from "@/components/post-parts";
import { PostNote } from "@/components/post-note";
import { Button } from "@/components/ui/button";
import { useOverflows } from "@/components/use-overflows";
import type { Post } from "@/lib/posts/types";

interface PostCardProps {
  post: Post;
  /** A short line above the content, e.g. when the post got its verdict. */
  label?: string | null;
  /** Rendered as the card's footer, e.g. the verdict buttons. */
  actions?: ReactNode;
}

/** A post in a list (the Library): no image, three lines of text with "Show full text". */
export function PostCard({ post, label, actions }: PostCardProps) {
  const [expanded, setExpanded] = useState(false);
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const clamped = useOverflows(summaryRef, !expanded);
  const titleId = `post-${post.id}-title`;
  const summaryId = useId();

  return (
    <article aria-labelledby={titleId} className="overflow-hidden rounded-xl bg-card text-card-foreground">
      <div className="flex flex-col gap-3 p-5 pb-2">
        {label ? <p className="text-sm font-medium text-primary">{label}</p> : null}
        <PostMeta post={post} />
        <PostTitle post={post} id={titleId} />
        <PostLinks post={post} />
        {post.summary ? (
          <p ref={summaryRef} id={summaryId} className={`${READING_TEXT} ${expanded ? "" : "line-clamp-3"}`}>
            <LinkedText text={post.summary} />
          </p>
        ) : null}
        <PostTags post={post} />
        <PostNote
          post={post}
          leading={
            clamped || expanded ? (
              <Button
                variant="ghost"
                size="sm"
                aria-expanded={expanded}
                aria-controls={summaryId}
                onClick={() => setExpanded((value) => !value)}
                className="-ml-2.5 text-primary aria-expanded:bg-transparent aria-expanded:text-primary"
              >
                {expanded ? "Show less" : "Show full text"}
              </Button>
            ) : null
          }
        />
      </div>

      {actions ? <div className="border-t">{actions}</div> : null}
    </article>
  );
}
