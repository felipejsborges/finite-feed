const ID_PATTERN = /[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}/gi;

/**
 * The 32-character ID in a Notion link or ID, or null if there is none.
 * Accepts `https://www.notion.so/workspace/Feed-<id>?v=<view>` (the view ID is
 * ignored), a bare 32-character ID, or a dashed UUID.
 */
export function parseNotionId(input: string): string | null {
  const path = input.trim().split(/[?#]/, 1)[0];
  const matches = path.match(ID_PATTERN);
  const last = matches?.at(-1);
  return last ? last.replaceAll("-", "").toLowerCase() : null;
}
