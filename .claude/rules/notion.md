---
paths:
  - "src/lib/posts/**"
  - "docs/notion-setup.md"
  - "scripts/notion-*.mts"
---

# Notion backend

- Changing a property name, type or status option means updating `notion-schema.ts`
  (names, `NOTION_PROPERTY_TYPES`, `REQUIRED_PROPERTIES`), `docs/notion-setup.md` (a test checks
  that its property table matches), the test fixtures in `src/lib/posts/__tests__/fixtures.ts`, and
  noting the migration in the PR description (existing users must edit their database by hand).
- Missing or mistyped optional properties must map to `null`, never throw: users' databases drift.
- The app's Notion calls stay inside `NotionPostRepository`. The only others are the setup tools:
  `notion-setup.ts` and `notion-doctor.ts`, run by `pnpm notion:setup` / `pnpm notion:doctor`.
- Pin the API version with `NOTION_API_VERSION` when creating a `Client`; never rely on the SDK default.
- Keep Notion calls few. Batch or cache rather than adding per-post requests
  (rate limit ~3 req/s, 100 results per page).
- Unit-test with a fake client (see `notion-repository.test.ts`); never call the real API in tests.
