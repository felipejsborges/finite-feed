/**
 * pnpm notion:doctor
 * Checks NOTION_TOKEN, NOTION_DATABASE_ID and the database's properties, and says what to fix.
 */
import { runDoctor } from "@/lib/posts/notion-doctor";
import { parseNotionId } from "@/lib/posts/notion-id";
import type { Finding } from "@/lib/posts/notion-setup";
import { createNotionClient, loadEnvFiles, print } from "./cli.mts";

loadEnvFiles();
console.log("Checking your Notion setup for Finite Feed\n");

const findings: Finding[] = [];
if (process.env.FEED_BACKEND === "demo") {
  findings.push({
    level: "warn",
    text: "FEED_BACKEND=demo: the app shows sample posts, not your database. Remove it to use Notion.",
  });
}

const token = process.env.NOTION_TOKEN?.trim();
if (!token) {
  findings.push({
    level: "fail",
    text: "NOTION_TOKEN is not set. Put your integration's secret in .env.local (see docs/notion-setup.md).",
  });
} else {
  const rawId = process.env.NOTION_DATABASE_ID?.trim();
  findings.push(...(await runDoctor(createNotionClient(token), rawId && (parseNotionId(rawId) ?? rawId))));
}

findings.forEach(print);

const problems = findings.filter((finding) => finding.level === "fail").length;
console.log(
  problems === 0
    ? "\nAll set. Start the app and open the feed."
    : `\n${problems === 1 ? "1 problem" : `${problems} problems`} to fix. Then run \`pnpm notion:doctor\` again.`,
);
process.exitCode = problems === 0 ? 0 : 1;
