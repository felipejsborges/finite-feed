import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const progress = (page: Page) => page.getByRole("region", { name: "Progress" });
const post = (page: Page, title: string) => page.getByRole("article", { name: title });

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
    await post(page, "Connect your Notion database").getByRole("button", { name: "Dislike" }).click();
    await expect(post(page, "Connect your Notion database")).toHaveCount(0);

    await page.getByRole("button", { name: "Undo" }).click();
    await expect(post(page, "Connect your Notion database")).toBeVisible();
    await expect(progress(page)).toHaveText("3 left");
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
