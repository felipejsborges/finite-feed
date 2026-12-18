import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const progress = (page: Page) => page.getByRole("region", { name: "Progress" });
const post = (page: Page, title: string) => page.getByRole("article", { name: title });

/** True when the page itself scrolls (the feed must fit the screen). */
const pageScrolls = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight);

async function markAsRead(page: Page, title: string) {
  await post(page, title).getByRole("button", { name: "Mark as read" }).click();
  await expect(post(page, title)).toHaveCount(0);
}

test.describe("feed", () => {
  test("counts the posts left", async ({ page }) => {
    await page.goto("/");
    await expect(progress(page)).toHaveText("3 left");
  });

  test("liking a post removes it, and the verdict persists", async ({ page }) => {
    await page.goto("/");
    await post(page, "Welcome to Finite Feed").getByRole("button", { name: "Like", exact: true }).click();

    await expect(post(page, "Welcome to Finite Feed")).toHaveCount(0);
    await expect(progress(page)).toHaveText("2 left");
    await expect(page.getByText("Liked", { exact: true })).toBeVisible();

    await page.reload();
    await expect(post(page, "Welcome to Finite Feed")).toHaveCount(0);
    await expect(progress(page)).toHaveText("2 left");
  });

  test("undo brings a post back", async ({ page }) => {
    await page.goto("/");
    await post(page, "Welcome to Finite Feed").getByRole("button", { name: "Dislike" }).click();
    await expect(post(page, "Welcome to Finite Feed")).toHaveCount(0);

    await page.getByRole("button", { name: "Undo" }).click();
    await expect(post(page, "Welcome to Finite Feed")).toBeVisible();
    await expect(progress(page)).toHaveText("3 left");
  });

  test("shows one post at a time, fitting the screen", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(post(page, "Welcome to Finite Feed")).toBeVisible();
    await expect(post(page, "Welcome to Finite Feed").getByRole("button", { name: "Mark as read" })).toBeInViewport();
    expect(await pageScrolls(page)).toBe(false);

    await post(page, "Welcome to Finite Feed").getByRole("button", { name: "Mark as read" }).click();
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(post(page, "Connect your Notion database")).toBeVisible();
  });

  test("a long post can be read in full inside the card", async ({ page }) => {
    await page.goto("/");
    await markAsRead(page, "Welcome to Finite Feed");
    await markAsRead(page, "Connect your Notion database");

    const card = post(page, "Fill the feed however you like");
    const lastParagraph = card.getByText(/^However the posts arrive/);
    await expect(lastParagraph).not.toBeInViewport();

    await card.getByRole("button", { name: "Show full text" }).click();
    const fullText = card.getByRole("region", { name: "Full text" });
    await lastParagraph.scrollIntoViewIfNeeded();
    await expect(lastParagraph).toBeInViewport();
    await expect(card.getByRole("button", { name: "Mark as read" })).toBeInViewport();
    expect(await fullText.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    expect(await pageScrolls(page)).toBe(false);

    await card.getByRole("button", { name: "Show less" }).click();
    await expect(fullText).toHaveCount(0);
  });

  test("shows every link of a post, and links in its text", async ({ page }) => {
    await page.goto("/");
    await markAsRead(page, "Welcome to Finite Feed");

    const card = post(page, "Connect your Notion database");
    const links = card.getByRole("list", { name: "Links" }).getByRole("link");
    await expect(links).toHaveText([
      "developers.notion.com",
      "notion.so/profile/integrations",
      "developers.notion.com/reference/intro",
    ]);
    await expect(links.first()).toHaveAttribute("href", "https://developers.notion.com/");
    await expect(links.first()).toHaveAttribute("target", "_blank");
    await expect(links.first()).toBeInViewport();

    await expect(card.getByRole("link", { name: "https://www.notion.so/profile/integrations" })).toHaveAttribute(
      "href",
      "https://www.notion.so/profile/integrations",
    );
  });

  test("the feed ends", async ({ page }) => {
    await page.goto("/");
    for (const title of [
      "Welcome to Finite Feed",
      "Connect your Notion database",
      "Fill the feed however you like",
    ]) {
      await post(page, title).getByRole("button", { name: "Mark as read" }).click();
      await expect(post(page, title)).toHaveCount(0);
    }

    await expect(progress(page)).toHaveText("0 left");
    await expect(page.getByRole("heading", { name: "You're done for now." })).toBeVisible();
    await expect(page.getByRole("link", { name: "See read posts" })).toHaveAttribute(
      "href",
      "/library?filter=read",
    );
  });
});

test.describe("feed when saving fails", () => {
  test.use({ allowedConsoleErrors: [/Failed to load resource/] });

  test("the post comes back and an error explains what to do", async ({ page }) => {
    await page.goto("/");
    // Server Actions are POSTs to the page with a Next-Action header: cut them off.
    await page.route("/", (route) =>
      route.request().method() === "POST" ? route.abort("internetdisconnected") : route.continue(),
    );

    await post(page, "Welcome to Finite Feed").getByRole("button", { name: "Like", exact: true }).click();

    await expect(page.getByText("Couldn't save. Check your connection, then reload the page.")).toBeVisible();
    await expect(post(page, "Welcome to Finite Feed")).toBeVisible();
    await expect(progress(page)).toHaveText("3 left");
  });
});

test.describe("notes", () => {
  test("a note saved in the feed stays with the post in the Library", async ({ page }) => {
    await page.goto("/");
    const card = post(page, "Welcome to Finite Feed");
    await card.getByRole("button", { name: "Add note" }).click();

    const dialog = page.getByRole("dialog", { name: "Add note" });
    await dialog.getByRole("textbox", { name: "Note" }).fill("Share this with the team");
    await dialog.getByRole("button", { name: "Save note" }).click();

    await expect(dialog).toHaveCount(0);
    await expect(page.getByText("Note saved", { exact: true })).toBeVisible();
    await expect(card.getByRole("button", { name: "Your note: Share this with the team. Edit note" })).toBeVisible();

    await page.reload();
    await expect(card.getByText("Share this with the team")).toBeVisible();

    await card.getByRole("button", { name: "Like", exact: true }).click();
    await expect(card).toHaveCount(0);
    await page.goto("/library?filter=liked");
    await expect(card.getByText("Share this with the team")).toBeVisible();
  });

  test("a note can be changed and removed in the Library", async ({ page }) => {
    await page.goto("/");
    await post(page, "Welcome to Finite Feed").getByRole("button", { name: "Like", exact: true }).click();
    await page.goto("/library?filter=liked");
    const card = post(page, "Welcome to Finite Feed");

    await card.getByRole("button", { name: "Add note" }).click();
    await page.getByRole("textbox", { name: "Note" }).fill("First thought");
    await page.getByRole("button", { name: "Save note" }).click();
    await expect(card.getByText("First thought")).toBeVisible();

    await card.getByRole("button", { name: "Edit note", exact: true }).click();
    const field = page.getByRole("dialog", { name: "Edit note" }).getByRole("textbox", { name: "Note" });
    await expect(field).toHaveValue("First thought");
    await field.fill("Second thought");
    await field.press("ControlOrMeta+Enter");
    await expect(card.getByText("Second thought")).toBeVisible();

    await card.getByRole("button", { name: "Edit note", exact: true }).click();
    await page.getByRole("textbox", { name: "Note" }).fill("");
    await page.getByRole("button", { name: "Save note" }).click();
    await expect(page.getByText("Note removed", { exact: true })).toBeVisible();

    await page.reload();
    await expect(card.getByRole("button", { name: "Add note" })).toBeVisible();
    await expect(card.getByText("Second thought")).toHaveCount(0);
  });
});
