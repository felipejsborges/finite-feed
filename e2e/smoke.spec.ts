import { expect, test } from "./fixtures";

test.describe("smoke (demo backend)", () => {
  test("feed shows unread demo posts", async ({ page }) => {
    await page.goto("/");
    const posts = page.getByRole("list", { name: "Posts" });
    await expect(posts.getByRole("article")).toHaveCount(3);
    await expect(page.getByRole("article", { name: "Welcome to Finite Feed" })).toBeVisible();
  });

  test("header links to the library", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Library" }).click();
    await expect(page).toHaveURL(/\/library$/);
    await expect(page.getByRole("link", { name: "Library" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();
  });
});
