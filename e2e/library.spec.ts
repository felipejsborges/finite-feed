import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const WELCOME = "Welcome to Finite Feed";
const CONNECT = "Connect your Notion database";

const post = (page: Page, title: string) => page.getByRole("article", { name: title });
const filterLink = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Filter" }).getByRole("link", { name, exact: true });

/** Give a post a verdict from the feed, the way a reader does. */
async function giveVerdict(page: Page, title: string, button: "Like" | "Dislike" | "Mark as read") {
  await page.goto("/");
  await post(page, title).getByRole("button", { name: button, exact: true }).click();
  await expect(post(page, title)).toHaveCount(0);
}

test.describe("library", () => {
  test("opens on Liked and explains an empty filter", async ({ page }) => {
    await page.goto("/library");
    await expect(filterLink(page, "Liked")).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { name: "No liked posts yet." })).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to the feed" })).toHaveAttribute("href", "/");
  });

  test("lists each post under its verdict", async ({ page }) => {
    await giveVerdict(page, WELCOME, "Like");
    await giveVerdict(page, CONNECT, "Mark as read");

    await page.goto("/library");
    await expect(post(page, WELCOME)).toBeVisible();
    await expect(post(page, WELCOME).getByText(/^Liked on /)).toBeVisible();
    await expect(post(page, CONNECT)).toHaveCount(0);

    await filterLink(page, "Read").click();
    await expect(page).toHaveURL(/\/library\?filter=read$/);
    await expect(post(page, CONNECT)).toBeVisible();
    await expect(post(page, WELCOME)).toHaveCount(0);

    await filterLink(page, "Disliked").click();
    await expect(page.getByRole("heading", { name: "No disliked posts." })).toBeVisible();
  });

  test("changing a verdict moves the post to the other filter", async ({ page }) => {
    await giveVerdict(page, WELCOME, "Like");
    await page.goto("/library?filter=liked");
    await post(page, WELCOME).getByRole("button", { name: "Mark as read" }).click();

    await expect(post(page, WELCOME)).toHaveCount(0);
    await expect(page.getByText("Marked as read", { exact: true })).toBeVisible();

    await filterLink(page, "Read").click();
    await expect(post(page, WELCOME).getByText(/^Marked as read on /)).toBeVisible();
  });

  test("undo restores the previous verdict", async ({ page }) => {
    await giveVerdict(page, WELCOME, "Like");
    await page.goto("/library?filter=liked");
    await post(page, WELCOME).getByRole("button", { name: "Dislike" }).click();
    await expect(post(page, WELCOME)).toHaveCount(0);

    await page.getByRole("button", { name: "Undo" }).click();
    await expect(post(page, WELCOME)).toBeVisible();
  });

  test("moves a post back to the feed", async ({ page }) => {
    await giveVerdict(page, CONNECT, "Dislike");
    await page.goto("/library?filter=disliked");
    await post(page, CONNECT).getByRole("button", { name: "Move to feed" }).click();
    await expect(page.getByRole("heading", { name: "No disliked posts." })).toBeVisible();

    await page.goto("/");
    await expect(post(page, CONNECT)).toBeVisible();
    await expect(page.getByRole("region", { name: "Progress" })).toHaveText("3 left");
  });

  test("falls back to Liked for an unknown filter", async ({ page }) => {
    await page.goto("/library?filter=everything");
    await expect(filterLink(page, "Liked")).toHaveAttribute("aria-current", "page");
  });
});
