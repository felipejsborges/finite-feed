import { describe, expect, it } from "vitest";
import { formatPostDate, remainingLabel, sourceLabel } from "../format";

describe("formatPostDate", () => {
  it("formats date-only values without shifting the day", () => {
    expect(formatPostDate("2026-12-14")).toBe("Dec 14, 2026");
  });

  it("formats date-times in UTC", () => {
    expect(formatPostDate("2026-01-02T23:30:00.000Z")).toBe("Jan 2, 2026");
  });

  it("returns null for missing or invalid input", () => {
    expect(formatPostDate(null)).toBeNull();
    expect(formatPostDate("not a date")).toBeNull();
  });
});

describe("sourceLabel", () => {
  it("prefers the source", () => {
    expect(sourceLabel({ source: "Weekly digest", url: "https://example.com/a" })).toBe("Weekly digest");
  });

  it("falls back to the link's host without www", () => {
    expect(sourceLabel({ source: null, url: "https://www.example.com/a" })).toBe("example.com");
  });

  it("returns null when there is nothing usable", () => {
    expect(sourceLabel({ source: null, url: null })).toBeNull();
    expect(sourceLabel({ source: null, url: "not a url" })).toBeNull();
  });
});

describe("remainingLabel", () => {
  it("adds a plus when more posts exist", () => {
    expect(remainingLabel(100, true)).toBe("100+");
    expect(remainingLabel(3, false)).toBe("3");
  });
});
