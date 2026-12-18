/**
 * Domain model. Nothing in this file knows about Notion or React.
 */

/** A verdict the reader gives a post. A post with no verdict is "unread" and shows in the feed. */
export const VERDICTS = ["liked", "disliked", "read"] as const;
export type Verdict = (typeof VERDICTS)[number];

export type PostStatus = Verdict | "unread";

/** Longest note the app accepts. */
export const NOTE_MAX_LENGTH = 5000;

export function isVerdict(value: unknown): value is Verdict {
  return typeof value === "string" && (VERDICTS as readonly string[]).includes(value);
}

export interface Post {
  id: string;
  title: string;
  /** The main link: the original content. The title opens it. */
  url: string | null;
  /** Further links (sources, references, discussion), as written; see `postLinks()` in links.ts. */
  links: string[];
  summary: string | null;
  source: string | null;
  tags: string[];
  imageUrl: string | null;
  /** ISO 8601 date (or date-time) the content was published, if known. */
  publishedAt: string | null;
  status: PostStatus;
  /** ISO 8601 date-time the verdict was given. Null while unread. */
  reviewedAt: string | null;
  /** Where the post itself can be opened and edited (its Notion page). Null when the backend has none. */
  editUrl: string | null;
  /** The reader's own note on the post: an idea, or something to consider later. */
  note: string | null;
}

export interface PostList {
  posts: Post[];
  /** True when the backend holds more matching posts than were returned. */
  hasMore: boolean;
}

/**
 * The storage port. Implementations: Notion (production) and in-memory demo (local/e2e).
 */
export interface PostRepository {
  /** Posts without a verdict, newest first. */
  listUnread(): Promise<PostList>;
  /** Posts with the given verdict, most recently reviewed first. */
  listByVerdict(verdict: Verdict): Promise<PostList>;
  /** Set a verdict, or pass null to send the post back to the feed. */
  setVerdict(postId: string, verdict: Verdict | null): Promise<void>;
  /** Replace the post's note, or pass null to clear it. */
  setNote(postId: string, note: string | null): Promise<void>;
}
