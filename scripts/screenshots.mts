/**
 * pnpm screenshots [base URL]
 * Captures the README screenshots into docs/images from a running app on the demo backend
 * (`FEED_BACKEND=demo pnpm dev`, default http://localhost:3000), signed out with no password.
 */
import { mkdirSync } from "node:fs";
import { chromium, type Page } from "@playwright/test";

const baseURL = process.argv[2] ?? "http://localhost:3000";
const outDir = "docs/images";
// Hide toasts and the Next.js dev indicator: they are not part of the app's look.
const HIDE_CHROME = "[data-sonner-toaster], nextjs-portal { display: none !important; }";

async function reset(page: Page) {
  const response = await page.request.post(`${baseURL}/api/demo/reset`);
  if (response.status() !== 204) {
    throw new Error(`Demo reset answered ${response.status()}: start the app with FEED_BACKEND=demo.`);
  }
}

async function shoot(page: Page, path: string, name: string) {
  await page.goto(`${baseURL}${path}`);
  await page.addStyleTag({ content: HIDE_CHROME });
  // Posts stream in after the page shell: wait for the skeleton to go and images to load.
  await page.getByLabel("Loading posts").waitFor({ state: "detached" });
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${outDir}/${name}.png` });
  console.log(`✓ ${outDir}/${name}.png`);
}

async function giveVerdict(page: Page, title: string, button: string) {
  const post = page.getByRole("article", { name: title });
  await post.getByRole("button", { name: button, exact: true }).click();
  await post.waitFor({ state: "detached" });
}

async function addNote(page: Page, title: string, note: string) {
  await page.getByRole("article", { name: title }).getByRole("button", { name: "Add note" }).click();
  await page.getByRole("textbox", { name: "Note" }).fill(note);
  await page.getByRole("button", { name: "Save note" }).click();
  await page.getByRole("dialog").waitFor({ state: "detached" });
}

mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
const page = await browser.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });

try {
  await reset(page);
  await shoot(page, "/", "feed");

  await giveVerdict(page, "Welcome to Finite Feed", "Like");
  await addNote(page, "Connect your Notion database", "Try it with the reading list from last week");
  await giveVerdict(page, "Connect your Notion database", "Like");
  await giveVerdict(page, "Fill the feed however you like", "Mark as read");
  await shoot(page, "/", "done");
  await shoot(page, "/library?filter=liked", "library");
} finally {
  await reset(page).catch(() => {});
  await browser.close();
}
