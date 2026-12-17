import { isFullPage, type Client, type PropertyConfigurationRequest } from "@notionhq/client";
import {
  NOTION_PROPERTIES,
  NOTION_PROPERTY_TYPES,
  NOTION_STATUS_OPTIONS,
  REQUIRED_PROPERTIES,
  type NotionPropertyKey,
  type NotionPropertyType,
} from "./notion-schema";
import { VERDICTS } from "./types";

/** Names Notion shows in its "Property type" menu (and docs/notion-setup.md uses). */
export const PROPERTY_TYPE_LABELS: Record<NotionPropertyType, string> = {
  title: "Title",
  url: "URL",
  rich_text: "Text",
  select: "Select",
  multi_select: "Multi-select",
  date: "Date",
};

const STATUS_COLORS = { liked: "green", disliked: "red", read: "blue" } as const;

const PROPERTY_KEYS = Object.keys(NOTION_PROPERTIES) as NotionPropertyKey[];

/** The `properties` for creating a database the app can use, built from notion-schema.ts. */
export function databaseProperties(): Record<string, PropertyConfigurationRequest> {
  const config = (key: NotionPropertyKey): PropertyConfigurationRequest => {
    switch (NOTION_PROPERTY_TYPES[key]) {
      case "title":
        return { title: {} };
      case "url":
        return { url: {} };
      case "rich_text":
        return { rich_text: {} };
      case "multi_select":
        return { multi_select: { options: [] } };
      case "date":
        return { date: {} };
      case "select":
        return key === "status"
          ? {
              select: {
                options: VERDICTS.map((verdict) => ({
                  name: NOTION_STATUS_OPTIONS[verdict],
                  color: STATUS_COLORS[verdict],
                })),
              },
            }
          : { select: { options: [] } };
    }
  };
  return Object.fromEntries(PROPERTY_KEYS.map((key) => [NOTION_PROPERTIES[key], config(key)]));
}

/** A property as the API describes it in a data source's schema. */
export interface SchemaProperty {
  name: string;
  type: string;
  select?: { options: Array<{ name: string }> };
}

export type FindingLevel = "ok" | "info" | "warn" | "fail";

export interface Finding {
  level: FindingLevel;
  text: string;
}

/**
 * Compare a data source's properties with what the app expects.
 * `fail`: the app can't work. `warn`: a field will stay empty. `info`: optional and absent.
 */
export function checkSchema(properties: Record<string, SchemaProperty>): Finding[] {
  const existing = Object.values(properties);
  return PROPERTY_KEYS.map((key) => checkProperty(key, existing));
}

function checkProperty(key: NotionPropertyKey, existing: SchemaProperty[]): Finding {
  const name = NOTION_PROPERTIES[key];
  const type = NOTION_PROPERTY_TYPES[key];
  const label = PROPERTY_TYPE_LABELS[type];
  const required = REQUIRED_PROPERTIES.includes(key);
  const property = existing.find((candidate) => candidate.name === name);

  if (!property) {
    // A database always has exactly one title property; it is often still called "Name".
    const misnamed =
      type === "title"
        ? existing.find((candidate) => candidate.type === "title")
        : existing.find((candidate) => candidate.name.toLowerCase() === name.toLowerCase());
    if (misnamed) {
      return {
        level: required ? "fail" : "warn",
        text: `${name}: rename the "${misnamed.name}" property to "${name}" (names are case-sensitive).`,
      };
    }
    return required
      ? { level: "fail", text: `${name}: missing. Add a ${label} property named "${name}".` }
      : { level: "info", text: `${name}: not in the database (optional). Add a ${label} property named "${name}" to use it.` };
  }

  if (property.type !== type) {
    const hint =
      property.type === "status"
        ? ` Notion's built-in Status type doesn't work here: delete the property and add a Select named "${name}".`
        : ` Change its type to ${label}.`;
    return {
      level: required ? "fail" : "warn",
      text: `${name}: is a ${typeLabel(property.type)} property; the app needs ${label}.${hint}`,
    };
  }

  if (key === "status") {
    const options = new Set(property.select?.options.map((option) => option.name));
    const missing = VERDICTS.map((verdict) => NOTION_STATUS_OPTIONS[verdict]).filter(
      (option) => !options.has(option),
    );
    if (missing.length > 0) {
      return {
        level: "warn",
        text: `${name}: no ${missing.map((option) => `"${option}"`).join(", ")} option. Notion adds it the first time you give that verdict, or add it yourself.`,
      };
    }
  }

  return { level: "ok", text: `${name} (${label})` };
}

function typeLabel(type: string): string {
  return type in PROPERTY_TYPE_LABELS
    ? PROPERTY_TYPE_LABELS[type as NotionPropertyType]
    : type.replaceAll("_", " ");
}

export interface CreatedDatabase {
  id: string;
  url: string | null;
}

const SAMPLE_POST = {
  title: "Your feed is connected",
  summary:
    "Like, dislike or mark this post as read, and it moves to the Library. Then add your own rows to this database: by hand, with the Notion web clipper, or with an automation.",
};

/**
 * Create a database the app can use under a page shared with the integration,
 * with one sample post so the feed has something to show.
 */
export async function createFeedDatabase(
  client: Pick<Client, "databases" | "pages">,
  parentPageId: string,
  title: string,
): Promise<CreatedDatabase> {
  const database = await client.databases.create({
    parent: { type: "page_id", page_id: parentPageId },
    title: [{ type: "text", text: { content: title } }],
    initial_data_source: { properties: databaseProperties() },
  });

  const dataSourceId = "data_sources" in database ? database.data_sources[0]?.id : undefined;
  if (dataSourceId) {
    await client.pages.create({
      parent: { type: "data_source_id", data_source_id: dataSourceId },
      properties: {
        [NOTION_PROPERTIES.title]: { title: [{ type: "text", text: { content: SAMPLE_POST.title } }] },
        [NOTION_PROPERTIES.summary]: {
          rich_text: [{ type: "text", text: { content: SAMPLE_POST.summary } }],
        },
        [NOTION_PROPERTIES.publishedAt]: { date: { start: new Date().toISOString() } },
      },
    });
  }

  return { id: database.id.replaceAll("-", ""), url: "url" in database ? database.url : null };
}

export interface SharedPage {
  id: string;
  title: string;
  url: string | null;
}

/** Search pages one at a time; a few is plenty to find where the integration was given access. */
const MAX_SEARCH_PAGES = 3;

/**
 * The pages shared with the integration: the top of what it can see, where the feed database
 * can go. Pages inside those (access is inherited) and rows of databases are left out.
 */
export async function findSharedPages(client: Pick<Client, "search">): Promise<SharedPage[]> {
  const pages = [];
  let cursor: string | undefined;
  for (let i = 0; i < MAX_SEARCH_PAGES; i++) {
    const response = await client.search({
      filter: { property: "object", value: "page" },
      page_size: 100,
      ...(cursor ? { start_cursor: cursor } : {}),
    });
    pages.push(...response.results.filter(isFullPage).filter((page) => !page.in_trash));
    if (!response.has_more || !response.next_cursor) break;
    cursor = response.next_cursor;
  }

  const seen = new Set(pages.map((page) => page.id));
  return pages
    .filter(({ parent }) => {
      if (parent.type === "workspace") return true;
      if (parent.type === "page_id") return !seen.has(parent.page_id);
      if (parent.type === "block_id") return !seen.has(parent.block_id);
      return false; // a row of a database
    })
    .map((page) => {
      const title = Object.values(page.properties).find((property) => property.type === "title");
      const text = title?.type === "title" ? title.title.map((part) => part.plain_text).join("") : "";
      return { id: page.id.replaceAll("-", ""), title: text.trim() || "Untitled", url: page.url ?? null };
    });
}
