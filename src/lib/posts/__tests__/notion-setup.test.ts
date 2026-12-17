import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  NOTION_PROPERTIES,
  NOTION_PROPERTY_TYPES,
  REQUIRED_PROPERTIES,
  type NotionPropertyKey,
} from "../notion-schema";
import {
  checkSchema,
  createFeedDatabase,
  databaseProperties,
  findSharedPages,
  PROPERTY_TYPE_LABELS,
  type SchemaProperty,
} from "../notion-setup";

/** The schema Notion would report for a database created with databaseProperties(). */
function createdSchema(): Record<string, SchemaProperty> {
  return Object.fromEntries(
    Object.entries(databaseProperties()).map(([name, config]) => {
      const type = Object.keys(config).find((key) => key !== "type" && key !== "description")!;
      const options = (config as { select?: { options?: Array<{ name: string }> } }).select?.options;
      return [name, { name, type, ...(options ? { select: { options } } : {}) }];
    }),
  );
}

function without(schema: Record<string, SchemaProperty>, name: string) {
  const rest = { ...schema };
  delete rest[name];
  return rest;
}

const levelOf = (schema: Record<string, SchemaProperty>, name: string) =>
  checkSchema(schema).find((finding) => finding.text.startsWith(`${name}`))!;

describe("databaseProperties", () => {
  it("creates every property with its type, and the verdict options", () => {
    const properties = databaseProperties();
    for (const [key, name] of Object.entries(NOTION_PROPERTIES)) {
      expect(properties[name]).toHaveProperty(NOTION_PROPERTY_TYPES[key as NotionPropertyKey]);
    }
    expect(properties.Status).toEqual({
      select: {
        options: [
          { name: "Liked", color: "green" },
          { name: "Disliked", color: "red" },
          { name: "Read", color: "blue" },
        ],
      },
    });
  });
});

describe("checkSchema", () => {
  it("passes a database created by notion:setup", () => {
    expect(checkSchema(createdSchema()).every((finding) => finding.level === "ok")).toBe(true);
  });

  it("fails for a missing required property, and only notes a missing optional one", () => {
    expect(levelOf(without(createdSchema(), "Reviewed At"), "Reviewed At")).toEqual({
      level: "fail",
      text: 'Reviewed At: missing. Add a Date property named "Reviewed At".',
    });
    expect(levelOf(without(createdSchema(), "Tags"), "Tags").level).toBe("info");
  });

  it("asks to rename the default title property", () => {
    const schema = without(createdSchema(), "Title");
    schema.Name = { name: "Name", type: "title" };
    expect(levelOf(schema, "Title")).toMatchObject({ level: "fail", text: expect.stringContaining('rename the "Name" property') });
  });

  it("points out a name that differs only in case", () => {
    const schema = without(createdSchema(), "Published");
    schema.published = { name: "published", type: "date" };
    expect(levelOf(schema, "Published").text).toContain('rename the "published" property to "Published"');
  });

  it("explains that Notion's Status type is not a Select", () => {
    const schema = { ...createdSchema(), Status: { name: "Status", type: "status" } };
    expect(levelOf(schema, "Status")).toMatchObject({
      level: "fail",
      text: expect.stringContaining("built-in Status type doesn't work here"),
    });
  });

  it("warns about an optional property of the wrong type", () => {
    const schema = { ...createdSchema(), Image: { name: "Image", type: "files" } };
    expect(levelOf(schema, "Image")).toEqual({
      level: "warn",
      text: "Image: is a files property; the app needs URL. Change its type to URL.",
    });
  });

  it("warns about missing verdict options", () => {
    const schema = { ...createdSchema(), Status: { name: "Status", type: "select", select: { options: [{ name: "Liked" }] } } };
    expect(levelOf(schema, "Status")).toMatchObject({ level: "warn", text: expect.stringContaining('"Disliked", "Read"') });
  });
});

describe("docs/notion-setup.md", () => {
  it("documents the same properties, types and required flags as notion-schema.ts", () => {
    const docs = readFileSync("docs/notion-setup.md", "utf8");
    const rows = [...docs.matchAll(/^\| `([^`]+)` +\| ([^|]+?) +\| (yes|no) +\|/gm)].map(
      ([, name, type, required]) => ({ name, type, required: required === "yes" }),
    );
    const expected = (Object.keys(NOTION_PROPERTIES) as NotionPropertyKey[]).map((key) => ({
      name: NOTION_PROPERTIES[key],
      type: PROPERTY_TYPE_LABELS[NOTION_PROPERTY_TYPES[key]],
      required: REQUIRED_PROPERTIES.includes(key),
    }));
    expect(rows).toEqual(expected);
  });
});

describe("createFeedDatabase", () => {
  it("creates the database under the page and adds a sample post", async () => {
    const client = {
      databases: {
        create: vi.fn().mockResolvedValue({
          object: "database",
          id: "01234567-89ab-cdef-0123-456789abcdef",
          url: "https://www.notion.so/db",
          data_sources: [{ id: "ds-1", name: "Feed" }],
        }),
      },
      pages: { create: vi.fn().mockResolvedValue({ object: "page", id: "page-1" }) },
    };

    const created = await createFeedDatabase(client as never, "parent-page", "My Feed");

    expect(created).toEqual({ id: "0123456789abcdef0123456789abcdef", url: "https://www.notion.so/db" });
    expect(client.databases.create).toHaveBeenCalledWith({
      parent: { type: "page_id", page_id: "parent-page" },
      title: [{ type: "text", text: { content: "My Feed" } }],
      initial_data_source: { properties: databaseProperties() },
    });
    expect(client.pages.create).toHaveBeenCalledWith(
      expect.objectContaining({ parent: { type: "data_source_id", data_source_id: "ds-1" } }),
    );
  });
});

function page(id: string, parent: Record<string, unknown>, title = id, extra: Record<string, unknown> = {}) {
  return {
    object: "page",
    id,
    url: `https://www.notion.so/${id}`,
    parent,
    in_trash: false,
    properties: { title: { id: "title", type: "title", title: [{ plain_text: title }] } },
    ...extra,
  };
}

describe("findSharedPages", () => {
  it("returns the pages shared with the integration, not the pages inside them or database rows", async () => {
    const client = {
      search: vi.fn().mockResolvedValue({
        results: [
          page("aaaa-1", { type: "workspace", workspace: true }, "Reading"),
          page("bbbb-2", { type: "page_id", page_id: "aaaa-1" }, "Inside reading"),
          page("cccc-3", { type: "page_id", page_id: "not-shared" }, "Shared subpage"),
          page("dddd-4", { type: "data_source_id", data_source_id: "ds" }, "A row"),
          page("eeee-5", { type: "workspace", workspace: true }, "Deleted", { in_trash: true }),
        ],
        has_more: false,
        next_cursor: null,
      }),
    };

    expect(await findSharedPages(client as never)).toEqual([
      { id: "aaaa1", title: "Reading", url: "https://www.notion.so/aaaa-1" },
      { id: "cccc3", title: "Shared subpage", url: "https://www.notion.so/cccc-3" },
    ]);
    expect(client.search).toHaveBeenCalledWith(
      expect.objectContaining({ filter: { property: "object", value: "page" } }),
    );
  });

  it("follows the next page of results, up to a limit", async () => {
    const search = vi.fn().mockImplementation(async ({ start_cursor }: { start_cursor?: string }) => ({
      results: [page(`p-${start_cursor ?? "0"}`, { type: "workspace", workspace: true }, "", {})],
      has_more: true,
      next_cursor: `${Number(start_cursor ?? 0) + 1}`,
    }));

    const pages = await findSharedPages({ search } as never);

    expect(search).toHaveBeenCalledTimes(3);
    expect(pages.map((p) => p.id)).toEqual(["p0", "p1", "p2"]);
  });
});
