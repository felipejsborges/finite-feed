import "server-only";
import { Client, isFullDatabase, isFullPage } from "@notionhq/client";
import { NO_DATA_SOURCE_CODE } from "./load-problem";
import { noteToProperties, pageToPost, verdictToProperties } from "./notion-mapper";
import {
  NOTION_PAGE_SIZE,
  NOTION_PROPERTIES as P,
  NOTION_STATUS_OPTIONS,
} from "./notion-schema";
import type { PostList, PostRepository, Verdict } from "./types";

type QueryArgs = Omit<Parameters<Client["dataSources"]["query"]>[0], "data_source_id">;

export class NotionPostRepository implements PostRepository {
  private dataSourceId: Promise<string> | null = null;

  constructor(
    private readonly client: Client,
    private readonly databaseId: string,
  ) {}

  /** Notion databases contain data sources; queries run against the first one. */
  private resolveDataSourceId(): Promise<string> {
    this.dataSourceId ??= this.client.databases
      .retrieve({ database_id: this.databaseId })
      .then((db) => {
        const id = isFullDatabase(db) ? db.data_sources[0]?.id : undefined;
        if (!id) {
          throw Object.assign(
            new Error(
              "The Notion database has no data source, or the integration cannot see it. Share the database with your integration (••• → Connections).",
            ),
            { code: NO_DATA_SOURCE_CODE },
          );
        }
        return id;
      })
      .catch((error: unknown) => {
        this.dataSourceId = null; // allow a retry on the next request
        throw error;
      });
    return this.dataSourceId;
  }

  private async query(args: QueryArgs): Promise<PostList> {
    const response = await this.client.dataSources.query({
      data_source_id: await this.resolveDataSourceId(),
      page_size: NOTION_PAGE_SIZE,
      ...args,
    });
    return {
      posts: response.results.filter(isFullPage).map(pageToPost),
      hasMore: response.has_more,
    };
  }

  listUnread(): Promise<PostList> {
    return this.query({
      filter: { property: P.status, select: { is_empty: true } },
      sorts: [
        { property: P.publishedAt, direction: "descending" },
        { timestamp: "created_time", direction: "descending" },
      ],
    });
  }

  listByVerdict(verdict: Verdict): Promise<PostList> {
    return this.query({
      filter: { property: P.status, select: { equals: NOTION_STATUS_OPTIONS[verdict] } },
      sorts: [{ property: P.reviewedAt, direction: "descending" }],
    });
  }

  async setVerdict(postId: string, verdict: Verdict | null): Promise<void> {
    await this.client.pages.update({
      page_id: postId,
      properties: verdictToProperties(verdict),
    });
  }

  async setNote(postId: string, note: string | null): Promise<void> {
    await this.client.pages.update({ page_id: postId, properties: noteToProperties(note) });
  }
}
