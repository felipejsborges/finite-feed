import { describe, expect, it } from "vitest";
import { noteToProperties, pageToPost, statusFromOption, toRichText, verdictToProperties } from "../notion-mapper";
import { notionPage, richText } from "./fixtures";

describe("pageToPost", () => {
  it("maps every schema property", () => {
    expect(pageToPost(notionPage())).toEqual({
      id: "page-1",
      title: "Hello world",
      url: "https://example.com/post",
      links: [],
      summary: "A short summary",
      source: "Example Blog",
      tags: ["ai", "web"],
      imageUrl: null,
      publishedAt: "2026-12-01",
      status: "unread",
      reviewedAt: null,
      note: null,
      editUrl: "https://www.notion.so/page-1",
    });
  });

  it("reads the note, joining Notion's rich text items", () => {
    const page = notionPage({
      properties: { Notes: { id: "n", type: "rich_text", rich_text: [...richText("Idea: "), ...richText("try it")] } },
    });
    expect(pageToPost(page).note).toBe("Idea: try it");
  });

  it("reads links typed in the Links text, and text linked in Notion", () => {
    const linked = {
      ...richText("the discussion")[0],
      text: { content: "the discussion", link: { url: "https://forum.example/t/1" } },
      href: "https://forum.example/t/1",
    };
    const page = notionPage({
      properties: {
        Links: {
          id: "l",
          type: "rich_text",
          rich_text: [
            ...richText("https://github.com/example/repo\nexample.org/paper.pdf (not a link)\nSee "),
            linked,
            ...richText(", and https://github.com/example/repo again."),
          ],
        },
      },
    });
    expect(pageToPost(page).links).toEqual(["https://github.com/example/repo", "https://forum.example/t/1"]);
  });

  it("tolerates missing and mistyped optional properties", () => {
    const page = notionPage({
      properties: { Summary: undefined, Tags: undefined, Links: undefined, Source: { id: "s", type: "rich_text", rich_text: [] } },
    });
    const post = pageToPost(page);
    expect(post.summary).toBeNull();
    expect(post.tags).toEqual([]);
    expect(post.links).toEqual([]);
    expect(post.source).toBeNull();
  });

  it("falls back to 'Untitled' for a blank title", () => {
    const post = pageToPost(notionPage({ properties: { Title: { id: "title", type: "title", title: richText("  ") } } }));
    expect(post.title).toBe("Untitled");
  });

  it("prefers the Image property, then the page cover", () => {
    const cover = { type: "external", external: { url: "https://img.example/cover.png" } };
    expect(pageToPost(notionPage({ cover })).imageUrl).toBe("https://img.example/cover.png");

    const withImage = notionPage({
      cover,
      properties: { Image: { id: "i", type: "url", url: "https://img.example/own.png" } },
    });
    expect(pageToPost(withImage).imageUrl).toBe("https://img.example/own.png");
  });

  it("reads the verdict and review date", () => {
    const post = pageToPost(
      notionPage({
        properties: {
          Status: { id: "st", type: "select", select: { id: "x", name: "Liked", color: "green" } },
          "Reviewed At": { id: "r", type: "date", date: { start: "2026-12-10T08:00:00.000Z", end: null, time_zone: null } },
        },
      }),
    );
    expect(post.status).toBe("liked");
    expect(post.reviewedAt).toBe("2026-12-10T08:00:00.000Z");
  });
});

describe("statusFromOption", () => {
  it.each([
    ["Liked", "liked"],
    ["disliked", "disliked"],
    [" READ ", "read"],
    [null, "unread"],
    ["Something else", "unread"],
  ] as const)("%s → %s", (option, expected) => {
    expect(statusFromOption(option)).toBe(expected);
  });
});

describe("verdictToProperties", () => {
  const now = new Date("2026-12-16T12:00:00.000Z");

  it("sets the status option and review date", () => {
    expect(verdictToProperties("read", now)).toEqual({
      Status: { select: { name: "Read" } },
      "Reviewed At": { date: { start: "2026-12-16T12:00:00.000Z" } },
    });
  });

  it("clears both when the verdict is removed", () => {
    expect(verdictToProperties(null, now)).toEqual({
      Status: { select: null },
      "Reviewed At": { date: null },
    });
  });
});

describe("toRichText", () => {
  it("splits text into items of at most the chunk size", () => {
    const items = toRichText("a".repeat(4500));
    expect(items.map((item) => item.text.content.length)).toEqual([2000, 2000, 500]);
    expect(items.map((item) => item.text.content).join("")).toBe("a".repeat(4500));
  });

  it("never splits an emoji between two items", () => {
    const items = toRichText("ab😀cd", 3);
    expect(items.map((item) => item.text.content)).toEqual(["ab", "😀c", "d"]);
  });
});

describe("noteToProperties", () => {
  it("writes the note, or clears it", () => {
    expect(noteToProperties("Remember this")).toEqual({
      Notes: { rich_text: [{ type: "text", text: { content: "Remember this" } }] },
    });
    expect(noteToProperties(null)).toEqual({ Notes: { rich_text: [] } });
  });
});
