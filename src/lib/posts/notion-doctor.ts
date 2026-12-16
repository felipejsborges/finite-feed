import "server-only";
import { APIErrorCode, isFullDatabase, isFullDataSource, type Client } from "@notionhq/client";
import { remainingLabel } from "./format";
import { describeLoadProblem } from "./load-problem";
import { NotionPostRepository } from "./notion-repository";
import { checkSchema, type Finding } from "./notion-setup";

/**
 * Check the token, the database and its schema, then read the feed the way the
 * app does. Stops at the first step that fails, since later steps depend on it.
 */
export async function runDoctor(client: Client, databaseId: string | undefined): Promise<Finding[]> {
  const findings: Finding[] = [];

  try {
    const me = await client.users.me({});
    const workspace = me.type === "bot" ? me.bot.workspace_name : null;
    findings.push({
      level: "ok",
      text: `Token works: integration "${me.name ?? "unnamed"}"${workspace ? ` in ${workspace}` : ""}`,
    });
  } catch (error) {
    return [...findings, explain(error)];
  }

  if (!databaseId) {
    return [
      ...findings,
      {
        level: "fail",
        text: "NOTION_DATABASE_ID is not set. Create a database with `pnpm notion:setup <page link>`, or follow docs/notion-setup.md.",
      },
    ];
  }

  let dataSourceId: string | undefined;
  try {
    const database = await client.databases.retrieve({ database_id: databaseId });
    if (!isFullDatabase(database)) throw Object.assign(new Error("partial database"), { code: APIErrorCode.ObjectNotFound });
    dataSourceId = database.data_sources[0]?.id;
    const title = database.title.map((part) => part.plain_text).join("") || "Untitled";
    findings.push({ level: "ok", text: `Database "${title}" is shared with the integration` });
  } catch (error) {
    if (isCode(error, APIErrorCode.ValidationError)) {
      return [
        ...findings,
        {
          level: "fail",
          text: `NOTION_DATABASE_ID doesn't point to a database (is it a page's ID?). Notion says: ${messageOf(error)}`,
        },
      ];
    }
    return [...findings, explain(error)];
  }

  if (!dataSourceId) {
    return [...findings, { level: "fail", text: "The database has no data source the integration can see." }];
  }

  try {
    const dataSource = await client.dataSources.retrieve({ data_source_id: dataSourceId });
    if (!isFullDataSource(dataSource)) throw new Error("Notion returned a partial data source.");
    findings.push(...checkSchema(dataSource.properties));
  } catch (error) {
    return [...findings, explain(error)];
  }
  if (findings.some((finding) => finding.level === "fail")) return findings;

  try {
    const { posts, hasMore } = await new NotionPostRepository(client, databaseId).listUnread();
    findings.push(
      posts.length > 0
        ? { level: "ok", text: `The feed reads: ${remainingLabel(posts.length, hasMore)} posts without a verdict` }
        : { level: "info", text: "The feed reads, and it's empty: add rows to the database to fill it." },
    );
  } catch (error) {
    findings.push(explain(error));
  }
  return findings;
}

function explain(error: unknown): Finding {
  const problem = describeLoadProblem(error);
  return { level: "fail", text: [`${problem.title}.`, ...problem.details].join(" ") };
}

function isCode(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === code;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
