import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://localhost:${PORT}`;

/** Test-only credentials for the e2e server (never use these anywhere else). */
export const E2E_PASSWORD = "e2e-password";
const E2E_SESSION_SECRET = "e2e-session-secret-at-least-32-characters";
export const SIGNED_IN_STATE = "e2e/.auth/signed-in.json";

export default defineConfig({
  testDir: "./e2e",
  // The demo backend's state is shared by all tests on the one server: run serially and reset it
  // before each test (see e2e/fixtures.ts).
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    // Optional: point at a preinstalled Chromium instead of `playwright install`.
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : {},
  },
  projects: [
    // Signs in once and saves the session cookie for the projects below.
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], storageState: SIGNED_IN_STATE },
      dependencies: ["setup"],
      testIgnore: /auth\.spec\.ts/,
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"], storageState: SIGNED_IN_STATE },
      dependencies: ["setup"],
      testIgnore: /auth\.spec\.ts/,
    },
    // Sign-in flows, starting signed out.
    { name: "auth", use: { ...devices["Desktop Chrome"] }, testMatch: /auth\.spec\.ts/ },
  ],
  // E2E runs against the in-memory demo backend (no Notion account needed),
  // with a password, like a real deployment.
  webServer: {
    command: "pnpm build && pnpm start:standalone",
    url: `${baseURL}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      FEED_BACKEND: "demo",
      PORT: String(PORT),
      APP_PASSWORD: E2E_PASSWORD,
      SESSION_SECRET: E2E_SESSION_SECRET,
    },
  },
});
