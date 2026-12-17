# Finite Feed

A self-hosted, Instagram-style feed that **ends**. Posts live in the user's own Notion database;
each post gets a verdict (liked, disliked, read) and leaves the feed. The Library page lists
posts by verdict. Built to replace endless scrolling, not to imitate it.

The project is public and generic: anyone with a Notion account can run it. Never hard-code
one person's topics, sources, branding or deployment details in code or defaults.

@AGENTS.md

## Commands

- `pnpm dev`: dev server on :3000. Use `FEED_BACKEND=demo pnpm dev` when you have no Notion credentials.
- `pnpm check`: lint + typecheck + unit tests. Run it before every commit.
- `pnpm test src/lib/posts`: run one folder or file (Vitest; no `--`). `pnpm test:watch` for watch mode.
- `pnpm test:e2e`: Playwright. Builds and serves the app on :3100 with the demo backend.
  In a sandbox without `playwright install`, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.
- `pnpm notion:doctor` checks a Notion setup from `.env.local`; `pnpm notion:setup [page link]` creates the database.
  Scripts in `scripts/` are `.mts`, run with tsx and the `react-server` condition (so `server-only` imports work).
- `pnpm build`: production build. Must succeed with **no** env vars set (Docker builds have no secrets).

## How data flows

- Storage port: `PostRepository` in `src/lib/posts/types.ts`. Backends: `NotionPostRepository`
  (production) and `DemoPostRepository` (in memory, used by dev and e2e). `getPostRepository()` picks one from env.
- Reads: `loadFeed()` / `loadPostsByVerdict()` in `queries.ts` wrap `'use cache'` reads (`cacheTag("posts")`).
  They never throw: on failure they return a `LoadProblem` (`load-problem.ts`) that pages show in place of posts.
- Writes: the `setVerdict` and `saveNote` Server Actions in `actions.ts` validate input with zod, write, then `updateTag("posts")`.
- Notion schema (property names, status options) lives only in `notion-schema.ts`; `docs/notion-setup.md` mirrors it.

## Conventions

- UI code never imports Notion. Components use `Post` and the functions in `queries.ts` / `actions.ts`.
- Server Components by default; add `"use client"` only for interactivity, as low in the tree as possible.
- Use shadcn/ui components from `src/components/ui` (add new ones with `pnpm dlx shadcn@latest add <name>`).
  Style with semantic tokens (`bg-background`, `text-muted-foreground`), not raw colors.
- Server-only modules start with `import "server-only"`.
- Env vars are parsed by `getServerEnv()` in `src/lib/env.ts`; add new ones there and to `.env.example`.
- Every behavior change gets a test: Vitest for logic (`__tests__/` next to the code), Playwright for user flows.
- E2E selectors use roles and accessible names (`getByRole`), not CSS classes or test ids.

## Gotchas

- Next.js 16 with Cache Components: a component that reads posts must `await connection()` first,
  inside a `<Suspense>` boundary. Otherwise Next prerenders it at build time and queries Notion during `next build`.
- An error thrown inside a `'use cache'` function reaches its caller redacted (a digest, no `code`),
  even on the server. Classify errors outside the cache (see `loadOrExplain` in `queries.ts`).
- Route handlers and pages are bundled separately: module state is not shared, and `instanceof` fails
  across them. Share instances through `globalThis` (see `repository.ts`) and duck-type them.
- GitHub Codespaces (`.devcontainer/`) serves a production build on the demo backend, with
  `HOSTNAME=0.0.0.0` (the standalone server binds to `HOSTNAME`). `next.config.ts` trusts that
  codespace's forwarded origin for Server Actions, and no other.
- `updateTag` works only inside Server Actions. Use `revalidateTag(tag, "max")` from Route Handlers.
- Notion API: SDK v5, API version `2025-09-03`. Queries go to **data sources** (`dataSources.query`),
  not databases; the repository resolves the data source from `NOTION_DATABASE_ID`. Rate limit is ~3 requests/second.
- Server Actions are public POST endpoints. Start every action with `if (!(await isAuthorized()))`
  (`src/lib/auth/guard.ts`) and validate every input. `src/proxy.ts` also guards pages, but a matcher
  change can silently skip actions, so never rely on it alone.
- E2E runs with a password: tests start signed in (setup project). Tests of sign-in itself go in
  `e2e/auth.spec.ts`, which starts signed out.
- `next dev` rewrites the Next.js block in `AGENTS.md`; commit whatever it writes.

## Working on this repo

- Plan and track work in `docs/roadmap.md`; tick items as they land.
- Skills in `.claude/skills` (installed with the `skills` CLI, pinned in `skills-lock.json`):
  `frontend-design` before designing UI, `shadcn` for components, `vercel-react-best-practices`
  for React/Next code, `vitest` and `playwright-best-practices` for tests, `playwright-cli` to
  drive the running app, `coding-guidelines` for every code change, `data-storytelling` for stats pages.
- Update skills with `npx skills update -p`; review the diff before committing (skills run with full agent permissions).
