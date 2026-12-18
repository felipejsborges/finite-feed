import type { PageObjectResponse } from "@notionhq/client";

const richText = (text: string) => [
  {
    type: "text",
    text: { content: text, link: null },
    annotations: {
      bold: false,
      italic: false,
      strikethrough: false,
      underline: false,
      code: false,
      color: "default",
    },
    plain_text: text,
    href: null,
  },
];

type PageOverrides = {
  id?: string;
  properties?: Record<string, unknown>;
  cover?: unknown;
};

/** A Notion page shaped like the API returns it, with the full Finite Feed schema filled in. */
export function notionPage(overrides: PageOverrides = {}): PageObjectResponse {
  return {
    object: "page",
    id: overrides.id ?? "page-1",
    url: "https://www.notion.so/page-1",
    cover: overrides.cover ?? null,
    properties: {
      Title: { id: "title", type: "title", title: richText("Hello world") },
      URL: { id: "u", type: "url", url: "https://example.com/post" },
      Links: { id: "l", type: "rich_text", rich_text: [] },
      Summary: { id: "s", type: "rich_text", rich_text: richText("A short summary") },
      Source: { id: "src", type: "select", select: { id: "1", name: "Example Blog", color: "default" } },
      Tags: {
        id: "t",
        type: "multi_select",
        multi_select: [
          { id: "a", name: "ai", color: "default" },
          { id: "b", name: "web", color: "default" },
        ],
      },
      Image: { id: "i", type: "url", url: null },
      Published: { id: "p", type: "date", date: { start: "2026-12-01", end: null, time_zone: null } },
      Status: { id: "st", type: "select", select: null },
      "Reviewed At": { id: "r", type: "date", date: null },
      Notes: { id: "n", type: "rich_text", rich_text: [] },
      ...overrides.properties,
    },
  } as unknown as PageObjectResponse;
}

export { richText };
