import { describe, expect, it } from "vitest";
import { DemoPostRepository } from "../demo-repository";
import type { Post } from "../types";

const post = (id: string, publishedAt: string): Post => ({
  id,
  title: id,
  url: null,
  links: [],
  summary: null,
  source: null,
  tags: [],
  imageUrl: null,
  publishedAt,
  status: "unread",
  reviewedAt: null,
  note: null,
  editUrl: null,
});

function repo() {
  let tick = 0;
  const now = () => new Date(Date.UTC(2026, 11, 16, 0, 0, tick++));
  return new DemoPostRepository([post("old", "2026-01-01"), post("new", "2026-06-01")], now);
}

describe("DemoPostRepository", () => {
  it("lists unread posts newest first", async () => {
    const { posts, hasMore } = await repo().listUnread();
    expect(posts.map((p) => p.id)).toEqual(["new", "old"]);
    expect(hasMore).toBe(false);
  });

  it("moves a post out of the feed when it gets a verdict", async () => {
    const r = repo();
    await r.setVerdict("new", "liked");

    expect((await r.listUnread()).posts.map((p) => p.id)).toEqual(["old"]);
    const liked = (await r.listByVerdict("liked")).posts;
    expect(liked).toHaveLength(1);
    expect(liked[0]).toMatchObject({ id: "new", status: "liked", reviewedAt: "2026-12-16T00:00:00.000Z" });
  });

  it("sorts a verdict list by most recently reviewed", async () => {
    const r = repo();
    await r.setVerdict("old", "read");
    await r.setVerdict("new", "read");
    expect((await r.listByVerdict("read")).posts.map((p) => p.id)).toEqual(["new", "old"]);
  });

  it("sends a post back to the feed when the verdict is cleared", async () => {
    const r = repo();
    await r.setVerdict("old", "disliked");
    await r.setVerdict("old", null);
    expect((await r.listUnread()).posts).toHaveLength(2);
    expect((await r.listByVerdict("disliked")).posts).toHaveLength(0);
  });

  it("does not leak internal state to callers", async () => {
    const r = repo();
    const { posts } = await r.listUnread();
    posts[0]!.status = "liked";
    expect((await r.listUnread()).posts).toHaveLength(2);
  });

  it("reset restores the initial state", async () => {
    const r = repo();
    await r.setVerdict("old", "liked");
    r.reset();
    expect((await r.listUnread()).posts).toHaveLength(2);
    expect((await r.listByVerdict("liked")).posts).toHaveLength(0);
  });

  it("saves and clears a note", async () => {
    const demo = repo();
    await demo.setNote("old", "Worth a second look");
    expect((await demo.listUnread()).posts.find((p) => p.id === "old")?.note).toBe("Worth a second look");
    await demo.setNote("old", null);
    expect((await demo.listUnread()).posts.find((p) => p.id === "old")?.note).toBeNull();
  });

  it("rejects unknown ids", async () => {
    await expect(repo().setVerdict("missing", "read")).rejects.toThrow("Post not found");
  });
});
