import { E2E_PASSWORD } from "../playwright.config";
import { expect, test } from "./fixtures";

test.describe("sign-in", () => {
  test("sends visitors to sign in, then back where they were going", async ({ page }) => {
    await page.goto("/library?filter=read");
    await expect(page).toHaveURL(/\/login\?next=%2Flibrary%3Ffilter%3Dread$/);

    await page.getByLabel("Password").fill("not the password");
    await page.getByRole("button", { name: "Sign in" }).click();
    // Filter by text: Next.js also renders an (empty) role="alert" route announcer.
    await expect(page.getByRole("alert").filter({ hasText: "Wrong password." })).toBeVisible();

    await page.getByLabel("Password").fill(E2E_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/library\?filter=read$/);
    await expect(page.getByRole("link", { name: "Read", exact: true })).toHaveAttribute("aria-current", "page");
  });

  test("sign out ends the session", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Password").fill(E2E_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("region", { name: "Progress" })).toBeVisible();

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("rejects requests without a session", async ({ request }) => {
    // A direct POST, like a Server Action call, gets 401 instead of a redirect.
    const post = await request.post("/", { maxRedirects: 0 });
    expect(post.status()).toBe(401);

    const page = await request.get("/library", { maxRedirects: 0 });
    expect(page.status()).toBe(307);
    expect(page.headers()["location"]).toContain("/login?next=%2Flibrary");
  });

  test("the health check needs no session and reveals nothing", async ({ request }) => {
    const health = await request.get("/api/health", { maxRedirects: 0 });
    expect(health.status()).toBe(200);
    expect(await health.json()).toEqual({ status: "ok" });
  });
});
