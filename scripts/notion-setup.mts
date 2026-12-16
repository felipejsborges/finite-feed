/**
 * pnpm notion:setup <link to a Notion page> [--title Feed]
 * Creates a database with the properties the app needs, inside a page shared with your integration.
 */
import { parseArgs } from "node:util";
import { describeLoadProblem } from "@/lib/posts/load-problem";
import { parseNotionId } from "@/lib/posts/notion-id";
import { createFeedDatabase } from "@/lib/posts/notion-setup";
import { createNotionClient, loadEnvFiles, print } from "./cli.mts";

const USAGE = `Usage: pnpm notion:setup <link to a Notion page> [--title "Feed"]

Creates the feed database inside that page. First, in Notion, open the page,
choose ••• → Connections, and add your integration.`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { title: { type: "string", default: "Feed" }, help: { type: "boolean", short: "h" } },
});

loadEnvFiles();
const token = process.env.NOTION_TOKEN?.trim();
const pageId = positionals[0] ? parseNotionId(positionals[0]) : null;

if (values.help) {
  console.log(USAGE);
} else if (!token) {
  print({ level: "fail", text: "NOTION_TOKEN is not set. Put your integration's secret in .env.local first (see docs/notion-setup.md)." });
  process.exitCode = 1;
} else if (!pageId) {
  console.error(positionals[0] ? `No Notion page ID in "${positionals[0]}".\n\n${USAGE}` : USAGE);
  process.exitCode = 1;
} else {
  try {
    const database = await createFeedDatabase(createNotionClient(token), pageId, values.title);
    print({ level: "ok", text: `Created the "${values.title}" database${database.url ? `: ${database.url}` : ""}` });
    if (process.env.NOTION_DATABASE_ID) {
      print({ level: "info", text: "This replaces the NOTION_DATABASE_ID you have set now. The old database stays as it is." });
    }
    console.log(`
Next:
  1. Add this line to .env.local (or .env for Docker):
     NOTION_DATABASE_ID=${database.id}
  2. Check the setup: pnpm notion:doctor`);
  } catch (error) {
    const problem = describeLoadProblem(error);
    const text =
      problem.kind === "notion-access"
        ? "Notion can't see that page. Open it, choose ••• → Connections, add your integration, then run this again."
        : [`${problem.title}.`, ...problem.details].join(" ");
    print({ level: "fail", text });
    process.exitCode = 1;
  }
}
