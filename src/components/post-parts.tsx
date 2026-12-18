import { ExternalLinkIcon } from "lucide-react";
import { formatPostDate, sourceLabel } from "@/lib/posts/format";
import { linkLabel, postLinks, splitLinks } from "@/lib/posts/links";
import type { Post } from "@/lib/posts/types";

const LINK_FOCUS = "rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

/** Source and publication date, e.g. "Example Blog  Dec 16, 2026", and a link to the post in Notion. */
export function PostMeta({ post }: { post: Post }) {
  const source = sourceLabel(post);
  const date = formatPostDate(post.publishedAt);
  if (!source && !date && !post.editUrl) return null;
  return (
    <p className="flex flex-wrap items-baseline gap-x-3 text-sm">
      {source ? <span className="font-semibold">{source}</span> : null}
      {date ? (
        <time dateTime={post.publishedAt ?? undefined} className="text-muted-foreground">
          {date}
        </time>
      ) : null}
      {post.editUrl ? (
        <a
          href={post.editUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`ml-auto text-primary underline-offset-4 hover:underline ${LINK_FOCUS}`}
        >
          Open in Notion
        </a>
      ) : null}
    </p>
  );
}

/** The post's title, linking to the original when there is a URL. */
export function PostTitle({ post, id }: { post: Post; id: string }) {
  return (
    <h2 id={id} className="text-xl leading-snug font-bold tracking-tight text-balance">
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
  );
}

/** Every link of the post, written out (host and path), each opening in a new tab. */
export function PostLinks({ post }: { post: Pick<Post, "url" | "links"> }) {
  const links = postLinks(post);
  if (links.length === 0) return null;
  return (
    <ul aria-label="Links" className="flex min-w-0 flex-col gap-1 text-sm">
      {links.map((href) => (
        <li key={href} className="min-w-0">
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            title={href}
            className={`inline-flex max-w-full items-center gap-1.5 text-primary underline-offset-4 hover:underline ${LINK_FOCUS}`}
          >
            <ExternalLinkIcon aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="truncate">{linkLabel(href)}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Text with its web addresses turned into links. */
export function LinkedText({ text }: { text: string }) {
  return splitLinks(text).map((part, index) =>
    part.href ? (
      <a
        key={index}
        href={part.href}
        target="_blank"
        rel="noopener noreferrer"
        className={`break-all text-primary underline underline-offset-4 ${LINK_FOCUS}`}
      >
        {part.text}
      </a>
    ) : (
      part.text
    ),
  );
}

export function PostTags({ post }: { post: Post }) {
  if (post.tags.length === 0) return null;
  return (
    <ul aria-label="Tags" className="flex flex-wrap gap-1.5">
      {post.tags.map((tag) => (
        <li key={tag} className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
          {tag}
        </li>
      ))}
    </ul>
  );
}

/** Reading text: keeps the line breaks written in Notion. */
export const READING_TEXT = "font-reading text-[1.0625rem] leading-[1.65] text-pretty whitespace-pre-line";

/** Text split into paragraphs at blank lines, as written in Notion. */
export function Paragraphs({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-[0.8em]">
      {text
        .split(/\n\s*\n/)
        .filter((paragraph) => paragraph.trim())
        .map((paragraph, index) => (
          <p key={index} className={READING_TEXT}>
            <LinkedText text={paragraph.trim()} />
          </p>
        ))}
    </div>
  );
}
