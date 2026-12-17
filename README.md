# Finite Feed

**A feed that ends.** Finite Feed is a small, self-hosted web app that shows content you choose,
one card at a time, like a social media feed, except it runs out. Like it, dislike it, or mark
it as read, and it leaves the feed. When the feed is empty, you're done.

<p align="center">
  <img src="docs/images/feed.png" width="260" alt="The feed: a large count of posts left, a segmented meter, and one post filling the screen, with Add note and Like, Dislike and Mark as read buttons">
  <img src="docs/images/done.png" width="260" alt="The end of the feed: 0 left, and the message You're done for now.">
  <img src="docs/images/library.png" width="260" alt="The Library filtered to liked posts, with Liked, Disliked and Read tabs, and a post with a note">
</p>

Your content lives in **your own Notion database**. Fill it however you like: by hand, with the
Notion web clipper, an RSS automation, or an AI agent that collects articles for you.

- **Feed**: every post you haven't given a verdict yet, newest first, one at a time and sized to
  the screen. A long post opens in full inside the card, so the page itself never scrolls
- **Notes**: jot an idea or something to consider later on any post; it stays with the post
- **Library**: posts you liked, disliked or read, with a one-tap filter
- **No lock-in**: Notion is the database; the app stores nothing itself
- **Self-hosted**: run it locally, on any VPS with Docker, or on any Node.js host

> Status: early development. See [`docs/roadmap.md`](docs/roadmap.md).

## Try it in your browser

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/felipejsborges/finite-feed?quickstart=1)

Runs the app with sample posts (the demo backend) in a GitHub Codespace, on your account's free
Codespaces hours. The first start builds the app, which takes a few minutes; then the app opens
in a new tab. If it doesn't, open the **Ports** tab and click the globe next to port 3000.
Delete the codespace at <https://github.com/codespaces> when you're done.

## Quick start (no account needed)

Requires Node.js 22+ and pnpm (`corepack enable`).

```bash
pnpm install
FEED_BACKEND=demo pnpm dev
```

Open <http://localhost:3000>. The demo backend keeps sample posts in memory.

## Use your Notion database

1. Follow [`docs/notion-setup.md`](docs/notion-setup.md) to create the integration and the
   database (or let `pnpm notion:setup` create the database).
2. `cp .env.example .env.local` and fill in `NOTION_TOKEN` and `NOTION_DATABASE_ID`.
3. `pnpm notion:doctor` checks the setup and says what to fix.
4. `pnpm dev`

| Variable             | Required          | Description                                        |
| -------------------- | ----------------- | -------------------------------------------------- |
| `FEED_BACKEND`       | no (`notion`)     | `notion` or `demo`                                 |
| `NOTION_TOKEN`       | for `notion`      | Internal integration secret                        |
| `NOTION_DATABASE_ID` | for `notion`      | ID from the database URL                           |
| `APP_PASSWORD`       | in production     | Password to open the app; sign-in is off if unset  |
| `SESSION_SECRET`     | with password     | 32+ random characters (`openssl rand -base64 32`)  |
| `DISABLE_AUTH`       | no                | `true` to run without a password on a private network |

## Deploy

```bash
cp .env.example .env   # fill it in
docker compose up -d --build
```

Set `APP_PASSWORD` and `SESSION_SECRET`, and put it behind HTTPS (the session cookie is
`Secure`). Details and a Caddy example are in [`docs/deployment.md`](docs/deployment.md).
If an AI agent manages your server, [`docs/deploy-with-an-agent.md`](docs/deploy-with-an-agent.md)
has a prompt for it.

## Develop

| Command          | What it does                                        |
| ---------------- | --------------------------------------------------- |
| `pnpm dev`       | Dev server                                          |
| `pnpm check`     | Lint, typecheck and unit tests (Vitest)             |
| `pnpm test:e2e`  | Playwright end-to-end tests on the demo backend     |
| `pnpm build`     | Production build (then `pnpm start:standalone`)     |
| `pnpm notion:doctor` | Check the Notion token, database and properties |
| `pnpm notion:setup`  | Create the Notion database in the page shared with your integration |
| `pnpm screenshots` | Recapture the README screenshots (with `FEED_BACKEND=demo pnpm dev` running) |

Stack: Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4,
shadcn/ui, Notion SDK, Vitest, Playwright.

The repository ships agent context for [Claude Code](https://claude.com/claude-code):
[`CLAUDE.md`](CLAUDE.md), path-scoped rules in `.claude/rules`, and skills in `.claude/skills`
(pinned in `skills-lock.json`; restore or update with `npx skills install` / `npx skills update -p`).

## License

[MIT](LICENSE)
