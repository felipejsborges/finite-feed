---
paths:
  - "src/lib/posts/**"
  - "docs/notion-setup.md"
---

# Notion backend

- Changing a property name, type or status option means updating `notion-schema.ts`,
  `docs/notion-setup.md`, the test fixtures in `src/lib/posts/__tests__/fixtures.ts`, and
  noting the migration in the PR description (existing users must edit their database by hand).
- Missing or mistyped optional properties must map to `null`, never throw: users' databases drift.
- Keep Notion calls inside `NotionPostRepository`. Batch or cache rather than adding per-post requests
  (rate limit ~3 req/s, 100 results per page).
- Unit-test with a fake client (see `notion-repository.test.ts`); never call the real API in tests.
