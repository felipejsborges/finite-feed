import type { ReactNode } from "react";
import { formatPostDate, sourceLabel } from "@/lib/posts/format";
import type { Post } from "@/lib/posts/types";

interface PostCardProps {
  post: Post;
  /** "compact" (Library): no image, two-line summary. */
  variant?: "full" | "compact";
  /** A short line above the content, e.g. when the post got its verdict. */
  note?: string | null;
  /** Rendered as the card's footer, e.g. the verdict buttons. */
  actions?: ReactNode;
}

export function PostCard({ post, variant = "full", note, actions }: PostCardProps) {
  const compact = variant === "compact";
  const titleId = `post-${post.id}-title`;
  const source = sourceLabel(post);
  const date = formatPostDate(post.publishedAt);

  return (
    <article aria-labelledby={titleId} className="overflow-hidden rounded-xl bg-card text-card-foreground">
      {post.imageUrl && !compact ? (
        // Plain <img>: posts link images from any host, which next/image would need listed one by one.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="aspect-[1.91/1] w-full bg-muted object-cover"
        />
      ) : null}

      <div className="flex flex-col gap-3 p-5">
        {note ? <p className="text-sm font-medium text-primary">{note}</p> : null}

        {source || date ? (
          <p className="flex flex-wrap items-baseline gap-x-3 text-sm">
            {source ? <span className="font-semibold">{source}</span> : null}
            {date ? (
              <time dateTime={post.publishedAt ?? undefined} className="text-muted-foreground">
                {date}
              </time>
            ) : null}
          </p>
        ) : null}

        <h2 id={titleId} className="text-xl leading-snug font-bold tracking-tight text-balance">
          {post.url ? (
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {post.title}
            </a>
          ) : (
            post.title
          )}
        </h2>

        {post.summary ? (
          <p
            className={`font-reading text-[1.0625rem] leading-[1.65] text-pretty ${compact ? "line-clamp-2" : ""}`}
          >
            {post.summary}
          </p>
        ) : null}

        {post.tags.length > 0 ? (
          <ul aria-label="Tags" className="flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <li key={tag} className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {actions ? <div className="border-t">{actions}</div> : null}
    </article>
  );
}
