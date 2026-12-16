import type { Client } from "@notionhq/client";
import { describe, expect, it, vi } from "vitest";
import { NO_DATA_SOURCE_CODE } from "../load-problem";
import { NotionPostRepository } from "../notion-repository";
import { notionPage } from "./fixtures";

function fakeClient() {
  const client = {
    databases: {
      retrieve: vi.fn().mockResolvedValue({
        object: "database",
        id: "db-1",
        title: [],
        data_sources: [{ id: "ds-1", name: "Posts" }],
      }),
    },
    dataSources: {
      query: vi.fn().mockResolvedValue({ results: [notionPage()], has_more: true }),
    },
    pages: { update: vi.fn().mockResolvedValue({}) },
  };
  return { client, repo: new NotionPostRepository(client as unknown as Client, "db-1") };
}

describe("NotionPostRepository", () => {
  it("queries unread posts from the database's data source", async () => {
    const { client, repo } = fakeClient();
    const { posts, hasMore } = await repo.listUnread();

    expect(client.databases.retrieve).toHaveBeenCalledWith({ database_id: "db-1" });
    expect(client.dataSources.query).toHaveBeenCalledWith(
      expect.objectContaining({
        data_source_id: "ds-1",
        filter: { property: "Status", select: { is_empty: true } },
      }),
    );
    expect(posts).toHaveLength(1);
    expect(hasMore).toBe(true);
  });

  it("resolves the data source once", async () => {
    const { client, repo } = fakeClient();
    await repo.listUnread();
    await repo.listByVerdict("liked");
    expect(client.databases.retrieve).toHaveBeenCalledTimes(1);
  });

  it("filters a verdict list by its Notion option name", async () => {
    const { client, repo } = fakeClient();
    await repo.listByVerdict("disliked");
    expect(client.dataSources.query).toHaveBeenCalledWith(
      expect.objectContaining({ filter: { property: "Status", select: { equals: "Disliked" } } }),
    );
  });

  it("retries data source resolution after a failure", async () => {
    const { client, repo } = fakeClient();
    client.databases.retrieve.mockRejectedValueOnce(new Error("network"));
    await expect(repo.listUnread()).rejects.toThrow("network");
    await expect(repo.listUnread()).resolves.toBeDefined();
  });

  it("explains a missing data source", async () => {
    const { client, repo } = fakeClient();
    client.databases.retrieve.mockResolvedValueOnce({ object: "database", id: "db-1", title: [], data_sources: [] });
    await expect(repo.listUnread()).rejects.toMatchObject({
      code: NO_DATA_SOURCE_CODE,
      message: expect.stringMatching(/Share the database with your integration/),
    });
  });

  it("writes a verdict to the page", async () => {
    const { client, repo } = fakeClient();
    await repo.setVerdict("page-1", "liked");
    expect(client.pages.update).toHaveBeenCalledWith({
      page_id: "page-1",
      properties: expect.objectContaining({ Status: { select: { name: "Liked" } } }),
    });
  });

  it("writes a note to the page", async () => {
    const { client, repo } = fakeClient();
    await repo.setNote("page-1", "An idea");
    expect(client.pages.update).toHaveBeenCalledWith({
      page_id: "page-1",
      properties: { Notes: { rich_text: [{ type: "text", text: { content: "An idea" } }] } },
    });
  });
});
