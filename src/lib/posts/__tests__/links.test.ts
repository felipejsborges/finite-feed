import { describe, expect, it } from "vitest";
import { findLinks, linkLabel, normalizeLink, postLinks, splitLinks } from "../links";

describe("normalizeLink", () => {
  it("keeps http and https links", () => {
    expect(normalizeLink("https://example.com/a?b=1")).toBe("https://example.com/a?b=1");
    expect(normalizeLink(" http://example.com ")).toBe("http://example.com/");
  });

  it("adds https:// to a bare domain", () => {
    expect(normalizeLink("example.com/post")).toBe("https://example.com/post");
  });

  it("refuses other schemes and non-links", () => {
    expect(normalizeLink("javascript:alert(1)")).toBeNull();
    expect(normalizeLink("mailto:a@example.com")).toBeNull();
    expect(normalizeLink("not a link")).toBeNull();
    expect(normalizeLink("")).toBeNull();
    expect(normalizeLink(null)).toBeNull();
  });
});

describe("splitLinks", () => {
  it("cuts text into plain pieces and links", () => {
    expect(splitLinks("Read https://example.com/a and http://b.example.")).toEqual([
      { text: "Read " },
      { text: "https://example.com/a", href: "https://example.com/a" },
      { text: " and " },
      { text: "http://b.example", href: "http://b.example/" },
      { text: "." },
    ]);
  });

  it("leaves out brackets and punctuation around a link, but keeps brackets inside it", () => {
    expect(findLinks("(see https://example.com/a), [https://example.com/b]!")).toEqual([
      "https://example.com/a",
      "https://example.com/b",
    ]);
    expect(findLinks("https://en.wikipedia.org/wiki/Finite_(album).")).toEqual([
      "https://en.wikipedia.org/wiki/Finite_(album)",
    ]);
  });

  it("returns text without links as one piece", () => {
    expect(splitLinks("No links here, not even example.com")).toEqual([
      { text: "No links here, not even example.com" },
    ]);
  });
});

describe("findLinks", () => {
  it("lists each link once, in order", () => {
    expect(findLinks("https://b.example/x\nhttps://a.example\nhttps://b.example/x")).toEqual([
      "https://b.example/x",
      "https://a.example/",
    ]);
  });
});

describe("postLinks", () => {
  it("puts the main link first and drops repeats and invalid links", () => {
    expect(
      postLinks({
        url: "https://example.com/post",
        links: ["https://example.com/post", "javascript:alert(1)", "https://other.example/ref"],
      }),
    ).toEqual(["https://example.com/post", "https://other.example/ref"]);
  });

  it("is empty for a post without links", () => {
    expect(postLinks({ url: null, links: [] })).toEqual([]);
  });
});

describe("linkLabel", () => {
  it("shows host and path, without scheme, www or a trailing slash", () => {
    expect(linkLabel("https://www.example.com/blog/post/")).toBe("example.com/blog/post");
    expect(linkLabel("https://example.com/")).toBe("example.com");
    expect(linkLabel("https://example.com/search?q=1")).toBe("example.com/search?q=1");
  });
});
