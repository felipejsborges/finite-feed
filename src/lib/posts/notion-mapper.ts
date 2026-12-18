import type { PageObjectResponse } from "@notionhq/client";
import { findLinks } from "./links";
import { NOTION_PROPERTIES as P, NOTION_STATUS_OPTIONS, NOTION_TEXT_CHUNK } from "./notion-schema";
import type { Post, PostStatus, Verdict } from "./types";

type PropertyValue = PageObjectResponse["properties"][string];
type PropertyOfType<T extends PropertyValue["type"]> = Extract<PropertyValue, { type: T }>;

/**
 * Read a property only if it exists and has the expected type.
 * Missing or mistyped optional properties map to null instead of throwing,
 * so a user's slightly different database still renders.
 */
function prop<T extends PropertyValue["type"]>(
  page: PageObjectResponse,
  name: string,
  type: T,
): PropertyOfType<T> | null {
  const value = page.properties[name];
  return value?.type === type ? (value as PropertyOfType<T>) : null;
}

function plainText(items: Array<{ plain_text: string }>): string {
  return items.map((item) => item.plain_text).join("");
}

function emptyToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function coverUrl(page: PageObjectResponse): string | null {
  const cover = page.cover;
  if (!cover) return null;
  if (cover.type === "external") return cover.external.url;
  if (cover.type === "file") return cover.file.url;
  return null;
}

/** Links typed into the text, and text linked in Notion (a link or a page mention), in order. */
function linksFromRichText(items: Array<{ plain_text: string; href: string | null }>): string[] {
  const found = items.flatMap((item) => findLinks(item.href ? `${item.href} ${item.plain_text}` : item.plain_text));
  return [...new Set(found)];
}

const verdictByOption = new Map<string, Verdict>(
  Object.entries(NOTION_STATUS_OPTIONS).map(([verdict, option]) => [
    option.toLowerCase(),
    verdict as Verdict,
  ]),
);

export function statusFromOption(optionName: string | null | undefined): PostStatus {
  if (!optionName) return "unread";
  return verdictByOption.get(optionName.trim().toLowerCase()) ?? "unread";
}

export function pageToPost(page: PageObjectResponse): Post {
  const title = prop(page, P.title, "title");
  const links = prop(page, P.links, "rich_text");
  const summary = prop(page, P.summary, "rich_text");
  const source = prop(page, P.source, "select");
  const tags = prop(page, P.tags, "multi_select");
  const image = prop(page, P.image, "url");
  const published = prop(page, P.publishedAt, "date");
  const status = prop(page, P.status, "select");
  const reviewed = prop(page, P.reviewedAt, "date");
  const notes = prop(page, P.notes, "rich_text");

  return {
    id: page.id,
    title: emptyToNull(title && plainText(title.title)) ?? "Untitled",
    url: emptyToNull(prop(page, P.url, "url")?.url),
    links: links ? linksFromRichText(links.rich_text) : [],
    summary: emptyToNull(summary && plainText(summary.rich_text)),
    source: emptyToNull(source?.select?.name),
    tags: tags?.multi_select.map((tag) => tag.name) ?? [],
    imageUrl: emptyToNull(image?.url) ?? coverUrl(page),
    publishedAt: published?.date?.start ?? null,
    status: statusFromOption(status?.select?.name),
    reviewedAt: reviewed?.date?.start ?? null,
    note: emptyToNull(notes && plainText(notes.rich_text)),
    editUrl: emptyToNull(page.url),
  };
}

/** The `properties` payload for `pages.update` that records (or clears) a verdict. */
export function verdictToProperties(verdict: Verdict | null, now: Date = new Date()) {
  return {
    [P.status]: { select: verdict ? { name: NOTION_STATUS_OPTIONS[verdict] } : null },
    [P.reviewedAt]: { date: verdict ? { start: now.toISOString() } : null },
  };
}

/**
 * Split text into rich text items Notion accepts (at most NOTION_TEXT_CHUNK characters each),
 * never between the two halves of a surrogate pair (e.g. an emoji).
 */
export function toRichText(text: string, chunkSize: number = NOTION_TEXT_CHUNK) {
  const items: Array<{ type: "text"; text: { content: string } }> = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + chunkSize, text.length);
    const last = text.charCodeAt(end - 1);
    if (end < text.length && last >= 0xd800 && last <= 0xdbff) end -= 1;
    items.push({ type: "text", text: { content: text.slice(start, end) } });
    start = end;
  }
  return items;
}

/** The `properties` payload for `pages.update` that replaces (or clears) the note. */
export function noteToProperties(note: string | null) {
  return { [P.notes]: { rich_text: note ? toRichText(note) : [] } };
}
