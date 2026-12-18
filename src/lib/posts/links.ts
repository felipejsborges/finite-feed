import type { Post } from "./types";

// A web address in running text. Trailing punctuation is trimmed afterwards.
const URL_IN_TEXT = /\bhttps?:\/\/[^\s<>"]+/gi;
const TRAILING_PUNCTUATION = /[.,;:!?'"*]+$/;

/** Drop punctuation that ends a sentence, and a closing bracket the URL didn't open. */
function trimUrl(raw: string): string {
  let url = raw.replace(TRAILING_PUNCTUATION, "");
  for (const [open, close] of [["(", ")"], ["[", "]"]] as const) {
    while (url.endsWith(close) && url.split(open).length < url.split(close).length) {
      url = url.slice(0, -1).replace(TRAILING_PUNCTUATION, "");
    }
  }
  return url;
}

/**
 * The http(s) URL for a link as someone typed it, or null when it isn't a web link.
 * "example.com/page" gets https://; other schemes (javascript:, file:) are refused.
 */
export function normalizeLink(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(value)
    ? value
    : /^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(value)
      ? `https://${value}`
      : null;
  if (!withScheme) return null;
  try {
    const url = new URL(withScheme);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

/** Text cut into plain pieces and web links, in order, for rendering links inline. */
export function splitLinks(text: string): Array<{ text: string; href?: string }> {
  const parts: Array<{ text: string; href?: string }> = [];
  let last = 0;
  for (const match of text.matchAll(URL_IN_TEXT)) {
    const url = trimUrl(match[0]);
    const href = normalizeLink(url);
    if (!href) continue;
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push({ text: url, href });
    last = match.index + url.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

/** Every web link in a text, in order, without repeats. */
export function findLinks(text: string): string[] {
  return unique(splitLinks(text).flatMap((part) => (part.href ? [part.href] : [])));
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

/** The post's main link and then its other links: valid web links only, without repeats. */
export function postLinks(post: Pick<Post, "url" | "links">): string[] {
  return unique([post.url, ...post.links].flatMap((link) => normalizeLink(link) ?? []));
}

/** "example.com/blog/post" for https://www.example.com/blog/post/ (no scheme, www or trailing slash). */
export function linkLabel(href: string): string {
  try {
    const url = new URL(href);
    const path = `${url.pathname}${url.search}`.replace(/\/$/, "");
    return `${url.hostname.replace(/^www\./, "")}${path}`;
  } catch {
    return href;
  }
}
