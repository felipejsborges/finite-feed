/**
 * pnpm notion:setup [<link to a Notion page>] [--title Feed]
 * Creates a database with the properties the app needs, inside a page shared with your integration.
 * Without a link, it uses the page shared with the integration, if there is exactly one.
 */
import { parseArgs } from "node:util";
import type { Client } from "@notionhq/client";
import { describeLoadProblem } from "@/lib/posts/load-problem";
import { parseNotionId } from "@/lib/posts/notion-id";
import { createFeedDatabase, findSharedPages } from "@/lib/posts/notion-setup";
import { createNotionClient, loadEnvFiles, print } from "./cli.mts";

const USAGE = `Usage: pnpm notion:setup [<link to a Notion page>] [--title "Feed"]

Creates the feed database inside that page. Without a link, it uses the page
shared with your integration, if there is exactly one.

If NOTION_DATABASE_ID is already set, it stops, so running it twice doesn't create
a second database. Add --replace to create a new one anyway.`;

const SHARE_A_PAGE =
  "Share a page with your integration: in Notion's Developer portal, open the integration, " +
  "choose Content access → Edit access and pick the page (or, on the page in Notion: ••• → Connections → add the integration).";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    title: { type: "string", default: "Feed" },
    replace: { type: "boolean", default: false },
    help: { type: "boolean", short: "h" },
  },
});

loadEnvFiles();
const token = process.env.NOTION_TOKEN?.trim();
const link = positionals[0];

if (values.help) {
  console.log(USAGE);
} else if (!token) {
  print({ level: "fail", text: "NOTION_TOKEN is not set. Put your integration's secret in .env.local first (see docs/notion-setup.md)." });
  process.exitCode = 1;
} else if (process.env.NOTION_DATABASE_ID && !values.replace) {
  print({
    level: "info",
    text: "NOTION_DATABASE_ID is already set, so there's a database already. Check it with `pnpm notion:doctor`. To create a new one anyway, add --replace.",
  });
} else if (link && !parseNotionId(link)) {
  console.error(`No Notion page ID in "${link}".\n\n${USAGE}`);
  process.exitCode = 1;
} else {
  try {
    const client = createNotionClient(token);
    const pageId = link ? parseNotionId(link) : await choosePage(client);
    if (pageId) await setUp(client, pageId);
  } catch (error) {
    const problem = describeLoadProblem(error);
    const text =
      problem.kind === "notion-access"
        ? `Notion can't see that page. ${SHARE_A_PAGE} Then run this again.`
        : [`${problem.title}.`, ...problem.details].join(" ");
    print({ level: "fail", text });
    process.exitCode = 1;
  }
}

/** The page shared with the integration, or null (and why) when there isn't exactly one. */
async function choosePage(client: Client): Promise<string | null> {
  const pages = await findSharedPages(client);
  if (pages.length === 1) {
    print({ level: "info", text: `Using "${pages[0].title}", the page shared with your integration.` });
    return pages[0].id;
  }
  process.exitCode = 1;
  if (pages.length === 0) {
    print({ level: "fail", text: `Your integration can't see any page yet. ${SHARE_A_PAGE} Then run this again.` });
  } else {
    print({ level: "fail", text: "Your integration can see several pages. Run this again with the link of the one that should hold the feed:" });
    for (const page of pages) console.log(`  ${page.title}: ${page.url ?? page.id}`);
  }
  return null;
}

async function setUp(client: Client, pageId: string): Promise<void> {
  const database = await createFeedDatabase(client, pageId, values.title);
  print({ level: "ok", text: `Created the "${values.title}" database${database.url ? `: ${database.url}` : ""}` });
  if (process.env.NOTION_DATABASE_ID) {
    print({ level: "info", text: "This replaces the NOTION_DATABASE_ID you have set now. The old database stays as it is." });
  }
  console.log(`
Next:
  1. Add this line to .env.local (or .env for Docker):
     NOTION_DATABASE_ID=${database.id}
  2. Check the setup: pnpm notion:doctor`);
}
