import { existsSync } from "node:fs";
import { styleText } from "node:util";
import { Client, LogLevel } from "@notionhq/client";
import { NOTION_API_VERSION } from "@/lib/posts/notion-schema";
import type { Finding, FindingLevel } from "@/lib/posts/notion-setup";

/** Load .env.local, then .env, like Next.js does. Variables already set in the shell win. */
export function loadEnvFiles(): void {
  for (const file of [".env.local", ".env"]) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
}

export function createNotionClient(token: string): Client {
  // Errors are reported by the scripts themselves; keep the SDK's own warnings out of the output.
  return new Client({ auth: token, notionVersion: NOTION_API_VERSION, logLevel: LogLevel.ERROR });
}

const MARKS: Record<FindingLevel, [string, Parameters<typeof styleText>[0]]> = {
  ok: ["✓", "green"],
  info: ["-", "gray"],
  warn: ["!", "yellow"],
  fail: ["✗", "red"],
};

export function print(finding: Finding): void {
  const [mark, color] = MARKS[finding.level];
  console.log(`${styleText(color, mark)} ${finding.text}`);
}
