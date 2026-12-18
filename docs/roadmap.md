# Roadmap

Build in small, shippable milestones. Each one ends with `pnpm check` and `pnpm test:e2e` green
and a commit. Tick the boxes as you go.

## M0: Foundation ✅

- [x] Next.js 16 (App Router, Cache Components), TypeScript, Tailwind 4, shadcn/ui
- [x] Domain model and `PostRepository` port (`src/lib/posts/types.ts`)
- [x] Notion backend (data sources API) and in-memory demo backend
- [x] Cached reads (now `loadFeed`, `loadPostsByVerdict`) and the `setVerdict` Server Action
- [x] Vitest unit tests, Playwright smoke test on the demo backend, GitHub Actions CI
- [x] Dockerfile (standalone output) and `compose.yaml`

## M1: The feed ✅

Goal: the home page feels like a calm Instagram feed, and it ends.

- [x] `PostCard`: image (or a tasteful placeholder), source, date (absolute, so server and browser render the same text), title, summary, tags; title opens `url` in a new tab
- [x] Action bar: **Like**, **Dislike**, **Mark as read**, wired to `setVerdict`
- [x] Optimistic removal from the feed (`useOptimistic` + `useTransition`), with a toast offering **Undo** (calls `setVerdict(id, null)`)
- [x] A clear end state: "0 left" and "You're done for now.", with links to the Library
- [x] Mobile first: one column, large tap targets, works one-handed
- [x] E2E: liking a post removes it from the feed; undo brings it back

Skills: `frontend-design` (pick a visual direction first), `shadcn`, `vercel-react-best-practices`, `playwright-best-practices`.

Design direction chosen: **Countdown**. The number of posts left is the signature element, with a
meter that turns grey from the left. Palette: fog `#EEF1F4`, white cards, ink `#1B2430`, slate
`#5D6876`, cobalt `#2F5BEA` reserved for the reader's actions. Type: Schibsted Grotesk for the
interface, Literata for reading text. Tokens live in `src/app/globals.css`.

## M2: Errors and edge cases ✅

- [x] Feed and Library explain setup and Notion problems in place of posts (invalid env, wrong token, database not shared, missing properties, Notion down), classified on the server; `error.tsx` catches the rest
- [x] Failed verdicts roll back the optimistic update and show an error toast (built in M1; e2e test in M2)
- [x] When `hasMore` is true, the countdown shows "100+" (older posts arrive as you clear these; no "load more", to keep the feed finite)
- [x] Images: plain `<img>` with lazy loading, so posts can link images from any host (decided in M1)

## M3: Library ✅

Goal: review what you liked, disliked or read, with one-tap filtering.

- [x] `/library?filter=liked|disliked|read` (default `liked`; unknown values fall back to it). The filter is a row of links, so each filter is a bookmarkable URL and works before JavaScript loads
- [x] Reuse `PostCard` in a compact variant (no image, two-line summary); show when it was reviewed
- [x] Change a verdict, or send a post back to the feed ("Move to feed"), with Undo that restores the previous verdict
- [x] Empty state per filter
- [x] E2E: verdicts from the feed appear under the right filter; changing, undoing and moving back to the feed

## M4: Access protection ✅

Server Actions accept direct POST requests, so a public deployment must be protected.

- [x] `APP_PASSWORD` env var; if set, every page and action requires a session. Production with the Notion backend refuses to serve without it, unless `DISABLE_AUTH=true`
- [x] `/login` page; signed, `httpOnly`, `secure` session cookie (HMAC keyed by `SESSION_SECRET` and the password, 30 days); "Sign out" in the header
- [x] `proxy.ts` redirects anonymous page requests to `/login` (and back afterwards), answers 401 to other requests; `setVerdict` also checks the session (defense in depth)
- [x] Rate-limit login attempts (in memory: 10 failures per IP and 100 overall per 15 minutes)
- [x] Unit tests for cookie signing, the limiter and the env rules; E2E for sign-in, sign-out and blocked requests (the whole e2e suite now runs with a password)

## M5: Easier onboarding ✅

- [x] `pnpm notion:setup <page link>`: creates the database with the right schema (from `notion-schema.ts`) under a page you choose, plus a sample post
- [x] `pnpm notion:doctor`: checks the token, the database connection and each property, reads the feed like the app does, and explains what's wrong
- [x] Screenshots in the README (`pnpm screenshots` recaptures them)
- [x] Try it in the browser: "Open in GitHub Codespaces" runs the demo with no install (`.devcontainer/`)
- [x] Found on the way: `Published` is required (the feed sorts by it); the Notion API version is pinned in code; `NOTION_DATABASE_ID` accepts a whole link

## Feedback round 1 ✅

From trying the demo in Codespaces.

- [x] One post at a time, sized to the screen (no page scroll); the next appears after a verdict
- [x] Long text: the card shows what fits, with a fade and **Show full text**, which opens the whole text in a scrollable region inside the card (the image hides to make room). The Library clamps summaries to three lines with the same button
- [x] Notes: an optional `Notes` text property; add, edit or remove a note from the feed or the Library (dialog; empty saves remove it). Long notes are split into 2,000-character Notion text items
- [x] Toasts moved to the top so they don't cover the verdict buttons
- [x] E2E: one post fits the screen; a long post reads in full; notes follow the post into the Library and can be changed and removed

Migration: existing Notion databases need a **Text** property named `Notes` to save notes
(`pnpm notion:doctor` reports it; new databases from `pnpm notion:setup` have it).

## Feedback round 2

- [x] Links on the card: the `URL` and any further links, written out (host and path) under the title, in the feed and the Library. Further links come from an optional `Links` text property (one per line, or text linked in Notion). Web addresses in summaries are clickable
- [x] Only http(s) links are shown; a bare `example.com` gets `https://`
- [x] **Open in Notion** on every card (Notion backend): the post's own page, to read or edit it. No extra API calls: the query already returns the page's address

Migration: to list several links, add a **Text** property named `Links` (optional; `pnpm notion:doctor` reports it).

## M6: Deploy

- [x] Write the deployment prompt for an AI agent on the server (`docs/deploy-with-an-agent.md`): the human steps, a prompt that keeps secrets out of the chat, and the checks after
- [x] `GET /api/health` (public, no Notion call) and a Docker health check
- [x] Notion tools without Node.js on the server: `docker compose run --rm notion notion:doctor`
- [x] The agent prompt covers everything after creating the Notion integration: the domain (DNS when the agent can manage it, else the server's own hostname or `sslip.io`), secrets, and the database. `notion:setup` needs no link (it finds the page shared with the integration) and won't create a second database by accident
- [ ] Deploy with Docker Compose behind HTTPS on the VPS
- [ ] Smoke test in production: open the feed, give a verdict, see it in Notion

## Ideas for later

- Installable PWA (manifest, icons) so it sits on the phone home screen in place of social apps
- Keyboard shortcuts on desktop (`l` like, `d` dislike, `r` read, `u` undo)
- A daily cap or "session length" setting
- A small stats page about reading habits (`data-storytelling` skill)
- Notion webhooks to refresh the cache immediately when rows change
