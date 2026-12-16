import type { Verdict } from "./types";

/**
 * Single source of truth for the Notion database layout.
 * docs/notion-setup.md documents the same table; keep them in sync.
 */
export const NOTION_PROPERTIES = {
  title: "Title", // title
  url: "URL", // url
  summary: "Summary", // rich_text
  source: "Source", // select
  tags: "Tags", // multi_select
  image: "Image", // url (falls back to the page cover)
  publishedAt: "Published", // date
  status: "Status", // select, options below; empty = unread
  reviewedAt: "Reviewed At", // date, set by the app
} as const;

/** Select option name in Notion for each verdict. */
export const NOTION_STATUS_OPTIONS: Record<Verdict, string> = {
  liked: "Liked",
  disliked: "Disliked",
  read: "Read",
};

/** Notion returns at most 100 results per request. */
export const NOTION_PAGE_SIZE = 100;
