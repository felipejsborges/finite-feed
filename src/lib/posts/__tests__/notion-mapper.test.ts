import { describe, expect, it } from "vitest";
import { pageToPost, statusFromOption, verdictToProperties } from "../notion-mapper";
import { notionPage, richText } from "./fixtures";

describe("pageToPost", () => {
  it("maps every schema property", () => {
    expect(pageToPost(notionPage())).toEqual({
      id: "page-1",
      title: "Hello world",
      url: "https://example.com/post",
      summary: "A short summary",
      source: "Example Blog",
      tags: ["ai", "web"],
      imageUrl: null,
      publishedAt: "2026-12-01",
      status: "unread",
      reviewedAt: null,
    });
  });

  it("tolerates missing and mistyped optional properties", () => {
    const page = notionPage({
      properties: { Summary: undefined, Tags: undefined, Source: { id: "s", type: "rich_text", rich_text: [] } },
    });
    const post = pageToPost(page);
    expect(post.summary).toBeNull();
    expect(post.tags).toEqual([]);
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
