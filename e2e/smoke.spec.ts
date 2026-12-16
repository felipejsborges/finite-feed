import { expect, test } from "./fixtures";

test.describe("smoke (demo backend)", () => {
  test("feed shows the newest unread demo post", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("article")).toHaveCount(1);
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
