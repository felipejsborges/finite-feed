import { expect, test as setup } from "@playwright/test";
import { E2E_PASSWORD, SIGNED_IN_STATE } from "../playwright.config";

setup("sign in", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Password").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("region", { name: "Progress" })).toBeVisible();
  await page.context().storageState({ path: SIGNED_IN_STATE });
});
