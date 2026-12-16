import { test as base, expect } from "@playwright/test";

export const test = base.extend<{
  resetDemo: void;
  failOnConsoleErrors: void;
  allowedConsoleErrors: RegExp[];
}>({
  /** Console errors a test expects, e.g. a request it aborts on purpose: `test.use({ allowedConsoleErrors: [...] })`. */
  allowedConsoleErrors: [[], { option: true }],
  /** Every test starts from the demo backend's sample posts, with no verdicts. */
  resetDemo: [
    async ({ request }, use) => {
      const response = await request.post("/api/demo/reset");
      expect(response.status(), "demo reset failed: is FEED_BACKEND=demo?").toBe(204);
      await use();
    },
    { auto: true },
  ],
  /** Hydration mismatches and runtime errors only show in the browser console: fail on them. */
  failOnConsoleErrors: [
    async ({ page, allowedConsoleErrors }, use) => {
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      page.on("pageerror", (error) => errors.push(error.message));
      await use();
      const unexpected = errors.filter((text) => !allowedConsoleErrors.some((allowed) => allowed.test(text)));
      expect(unexpected, "browser console errors").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
