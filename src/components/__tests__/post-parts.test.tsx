import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PostMeta } from "@/components/post-parts";
import type { Post } from "@/lib/posts/types";

const post: Post = {
  id: "p1",
  title: "A post",
  url: null,
  links: [],
  summary: null,
  source: "Example Blog",
  tags: [],
  imageUrl: null,
  publishedAt: "2026-12-01",
  status: "unread",
  reviewedAt: null,
  note: null,
  editUrl: null,
};

describe("PostMeta", () => {
  it("links to the post in Notion, in a new tab", () => {
    const html = renderToStaticMarkup(<PostMeta post={{ ...post, editUrl: "https://www.notion.so/page-1" }} />);
    expect(html).toMatch(
      /<a href="https:\/\/www\.notion\.so\/page-1" target="_blank" rel="noopener noreferrer"[^>]*>Open in Notion<\/a>/,
    );
  });

  it("has no Notion link when the backend has no page for the post", () => {
    expect(renderToStaticMarkup(<PostMeta post={post} />)).not.toContain("Open in Notion");
  });

  it("shows the link even without a source or date", () => {
    const html = renderToStaticMarkup(
      <PostMeta post={{ ...post, source: null, publishedAt: null, editUrl: "https://www.notion.so/page-1" }} />,
    );
    expect(html).toContain("Open in Notion");
  });
});
