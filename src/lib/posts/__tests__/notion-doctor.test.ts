import { APIErrorCode, type Client } from "@notionhq/client";
import { describe, expect, it, vi } from "vitest";
import { runDoctor } from "../notion-doctor";
import { databaseProperties } from "../notion-setup";
import { notionPage } from "./fixtures";

function schema() {
  return Object.fromEntries(
    Object.entries(databaseProperties()).map(([name, config]) => {
      const type = Object.keys(config)[0];
      return [name, { id: name, name, type, ...config }];
    }),
  );
}

function fakeClient() {
  const client = {
    users: {
      me: vi.fn().mockResolvedValue({ object: "user", id: "bot-1", type: "bot", name: "Feed", bot: { workspace_name: "Acme" } }),
    },
    databases: {
      retrieve: vi.fn().mockResolvedValue({
        object: "database",
        id: "db-1",
        title: [{ plain_text: "My feed" }],
        data_sources: [{ id: "ds-1", name: "My feed" }],
      }),
    },
    dataSources: {
      retrieve: vi.fn().mockResolvedValue({ object: "data_source", id: "ds-1", title: [], properties: schema() }),
      query: vi.fn().mockResolvedValue({ results: [notionPage(), notionPage({ id: "page-2" })], has_more: false }),
    },
  };
  return { client, doctor: (id: string | null = "db-1") => runDoctor(client as unknown as Client, id ?? undefined) };
}

const apiError = (code: string, message = "Notion error") => Object.assign(new Error(message), { code });

describe("runDoctor", () => {
  it("reports a working setup", async () => {
    const { doctor } = fakeClient();
    const findings = await doctor();
    expect(findings.every((finding) => finding.level === "ok")).toBe(true);
    expect(findings[0].text).toBe('Token works: integration "Feed" in Acme');
    expect(findings[1].text).toBe('Database "My feed" is shared with the integration');
    expect(findings.at(-1)!.text).toBe("The feed reads: 2 posts without a verdict");
  });

  it("stops at a rejected token", async () => {
    const { client, doctor } = fakeClient();
    client.users.me.mockRejectedValueOnce(apiError(APIErrorCode.Unauthorized));
    const findings = await doctor();
    expect(findings).toEqual([{ level: "fail", text: expect.stringMatching(/^Notion didn't accept the token\. Check NOTION_TOKEN/) }]);
    expect(client.databases.retrieve).not.toHaveBeenCalled();
  });

  it("asks for NOTION_DATABASE_ID when it is missing", async () => {
    const { doctor } = fakeClient();
    expect((await doctor(null)).at(-1)).toMatchObject({ level: "fail", text: expect.stringContaining("notion:setup") });
  });

  it("explains how to share a database it can't see", async () => {
    const { client, doctor } = fakeClient();
    client.databases.retrieve.mockRejectedValueOnce(apiError(APIErrorCode.ObjectNotFound));
    expect((await doctor()).at(-1)!.text).toMatch(/Can't open your Notion database.*Connections/);
  });

  it("says when the ID belongs to a page, not a database", async () => {
    const { client, doctor } = fakeClient();
    client.databases.retrieve.mockRejectedValueOnce(apiError(APIErrorCode.ValidationError, "Provided ID is a page."));
    expect((await doctor()).at(-1)!.text).toBe(
      "NOTION_DATABASE_ID doesn't point to a database (is it a page's ID?). Notion says: Provided ID is a page.",
    );
  });

  it("lists schema problems and doesn't read the feed", async () => {
    const { client, doctor } = fakeClient();
    const rest: Record<string, unknown> = schema();
    delete rest.Status;
    client.dataSources.retrieve.mockResolvedValueOnce({ object: "data_source", id: "ds-1", title: [], properties: rest });
    const findings = await doctor();
    expect(findings).toContainEqual({ level: "fail", text: 'Status: missing. Add a Select property named "Status".' });
    expect(client.dataSources.query).not.toHaveBeenCalled();
  });

  it("notes an empty feed", async () => {
    const { client, doctor } = fakeClient();
    client.dataSources.query.mockResolvedValueOnce({ results: [], has_more: false });
    expect((await doctor()).at(-1)).toMatchObject({ level: "info", text: expect.stringContaining("empty") });
  });
});
