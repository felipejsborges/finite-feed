import type { Verdict } from "./types";

/**
 * Notion API version, pinned here rather than left to the SDK default: from
 * 2026-12-01, queries return only the title unless they list properties.
 */
export const NOTION_API_VERSION = "2025-09-03";

/**
 * Single source of truth for the Notion database layout.
 * docs/notion-setup.md documents the same table; keep them in sync.
 */
export const NOTION_PROPERTIES = {
  title: "Title", // title
  url: "URL", // url
  links: "Links", // rich_text: more links, one per line (any text with links works)
  summary: "Summary", // rich_text
  source: "Source", // select
  tags: "Tags", // multi_select
  image: "Image", // url (falls back to the page cover)
  publishedAt: "Published", // date; the feed sorts by it, so it must exist (values may be empty)
  status: "Status", // select, options below; empty = unread
  reviewedAt: "Reviewed At", // date, set by the app
  notes: "Notes", // rich_text, written by the app; without it, notes can't be saved
} as const;

export type NotionPropertyKey = keyof typeof NOTION_PROPERTIES;
export type NotionPropertyType = "title" | "url" | "rich_text" | "select" | "multi_select" | "date";

/** The Notion type each property must have. */
export const NOTION_PROPERTY_TYPES: Record<NotionPropertyKey, NotionPropertyType> = {
  title: "title",
  url: "url",
  links: "rich_text",
  summary: "rich_text",
  source: "select",
  tags: "multi_select",
  image: "url",
  publishedAt: "date",
  status: "select",
  reviewedAt: "date",
  notes: "rich_text",
};

/** Without these the app can't work. The others may be left out: their fields stay empty. */
export const REQUIRED_PROPERTIES: readonly NotionPropertyKey[] = [
  "title",
  "publishedAt", // queries sort by it, and Notion rejects a sort on a missing property
  "status",
  "reviewedAt",
];

/** Select option name in Notion for each verdict. */
export const NOTION_STATUS_OPTIONS: Record<Verdict, string> = {
  liked: "Liked",
  disliked: "Disliked",
  read: "Read",
};

/** Notion accepts at most 2000 characters in one rich text item. */
export const NOTION_TEXT_CHUNK = 2000;

/** Notion returns at most 100 results per request. */
export const NOTION_PAGE_SIZE = 100;
