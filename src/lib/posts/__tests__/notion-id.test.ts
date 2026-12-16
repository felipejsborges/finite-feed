import { describe, expect, it } from "vitest";
import { parseNotionId } from "../notion-id";

const ID = "0123456789abcdef0123456789abcdef";

describe("parseNotionId", () => {
  it.each([
    ["a bare ID", ID],
    ["a dashed UUID", "01234567-89ab-cdef-0123-456789abcdef"],
    ["upper case", ID.toUpperCase()],
    ["a database link with a view", `https://www.notion.so/acme/${ID}?v=fedcba9876543210fedcba9876543210`],
    ["a page link with a title", `https://www.notion.so/acme/My-Feed-${ID}`],
    ["a link with a fragment", `https://notion.so/${ID}#fedcba9876543210fedcba9876543210`],
    ["surrounding spaces", `  ${ID}  `],
  ])("reads %s", (_, input) => {
    expect(parseNotionId(input)).toBe(ID);
  });

  it.each(["", "abc", "https://www.notion.so/acme/Feed", "0123456789abcdef"])("rejects %j", (input) => {
    expect(parseNotionId(input)).toBeNull();
  });
});
