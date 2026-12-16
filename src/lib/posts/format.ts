import { isVerdict, type Post, type Verdict } from "./types";

/** Button label and confirmation label for each verdict. The toast reuses the button's verb. */
export const VERDICT_COPY: Record<Verdict, { action: string; done: string }> = {
  liked: { action: "Like", done: "Liked" },
  disliked: { action: "Dislike", done: "Disliked" },
  read: { action: "Mark as read", done: "Marked as read" },
};

/** Copy for clearing a verdict, which sends the post back to the feed. */
export const MOVE_TO_FEED_COPY = { action: "Move to feed", done: "Moved to feed" };

/** Library filter tabs, in display order. */
export const LIBRARY_FILTERS: Array<{ verdict: Verdict; label: string }> = [
  { verdict: "liked", label: "Liked" },
  { verdict: "disliked", label: "Disliked" },
  { verdict: "read", label: "Read" },
];

/** The `?filter=` value of the Library page; anything unknown falls back to "liked". */
export function parseLibraryFilter(value: string | string[] | undefined): Verdict {
  const first = Array.isArray(value) ? value[0] : value;
  return isVerdict(first) ? first : "liked";
}

// A fixed locale and time zone keep server and client renders identical (no hydration mismatch).
const dateFormat = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "Dec 14, 2026" for an ISO date or date-time; null when missing or unparseable. */
export function formatPostDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : dateFormat.format(date);
}

/** The post's source, or the link's host name when no source is set. */
export function sourceLabel(post: Pick<Post, "source" | "url">): string | null {
  if (post.source) return post.source;
  if (!post.url) return null;
  try {
    return new URL(post.url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** "3", or "100+" when the backend holds more than it returned. */
export function remainingLabel(count: number, hasMore: boolean): string {
  return hasMore ? `${count}+` : String(count);
}

/** "Liked on Dec 16, 2026": when the post got its verdict. Null for unread posts or a missing date. */
export function reviewedLabel(post: Pick<Post, "status" | "reviewedAt">): string | null {
  if (post.status === "unread") return null;
  const date = formatPostDate(post.reviewedAt);
  return date ? `${VERDICT_COPY[post.status].done} on ${date}` : null;
}
