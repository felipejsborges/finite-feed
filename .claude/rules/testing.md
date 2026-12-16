---
paths:
  - "e2e/**"
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "playwright.config.ts"
  - "vitest.config.mts"
---

# Tests

- E2E runs against the demo backend (`FEED_BACKEND=demo`), whose state is in memory and shared by
  every test in the server process. Tests that change verdicts must not depend on order: use
  posts no other test touches, or restore the state they change.
- Prefer web-first assertions (`await expect(locator).toBeVisible()`) over manual waits.
- Run the Playwright suite with `--trace off` unless debugging a failure.
