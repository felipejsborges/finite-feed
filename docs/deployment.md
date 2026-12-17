# Deployment

Finite Feed is a single Node.js server with no database of its own: Notion is the database.
Any host that runs Docker or Node.js 22+ works.

## Docker Compose (VPS)

Requirements: Docker with the Compose plugin, a domain or subdomain pointing at the server,
and a reverse proxy for HTTPS.

```bash
git clone https://github.com/<owner>/finite-feed.git
cd finite-feed
cp .env.example .env        # fill in NOTION_TOKEN, NOTION_DATABASE_ID, APP_PASSWORD, SESSION_SECRET
docker compose run --rm notion notion:doctor   # checks the Notion setup (see below)
docker compose up -d --build
curl http://127.0.0.1:3000/api/health          # expect {"status":"ok"}
```

The container listens on `127.0.0.1:3000` only (set `HOST_PORT` in `.env` to change it).
Secrets are read at runtime from `.env`; they are never baked into the image.

### Health check

`GET /api/health` needs no sign-in and answers `200 {"status":"ok"}`, or
`503 {"status":"misconfigured"}` when the environment is invalid (open the app to see what's
wrong). It does not call Notion. Docker uses it as the container's health check
(`docker compose ps` shows `healthy`); point an uptime monitor at it too.

### Notion tools on the server

The server needs no Node.js: the `notion` service in `compose.yaml` runs the setup tools in a
container, with the same `.env`.

```bash
docker compose run --rm notion notion:setup    # create the database in the page shared with the integration
docker compose run --rm notion notion:doctor   # check the setup
```

See [`notion-setup.md`](notion-setup.md) for sharing a page with the integration.
`notion:setup` prints a `NOTION_DATABASE_ID=...` line: add it to `.env`, then run
`docker compose up -d` again.

### HTTPS with Caddy (example)

```caddyfile
feed.example.com {
  reverse_proxy 127.0.0.1:3000
}
```

Any reverse proxy works (Nginx, Traefik, a Hostinger panel proxy). Do not expose port 3000 publicly.

### Sign-in

The app refuses to serve pages in production unless `APP_PASSWORD` and `SESSION_SECRET` are
set (or `DISABLE_AUTH=true`, for a deployment reachable only from a private network).

- Generate the secret with `openssl rand -base64 32`.
- Serve the app over HTTPS: in production the session cookie is `Secure`, so signing in over
  plain HTTP does not work (except on `localhost`).
- Sessions last 30 days. "Sign out" ends the session on that device; to sign out every device,
  change `SESSION_SECRET` (or the password) and restart.
- Failed sign-ins are rate-limited per IP address (10 per 15 minutes) and overall (100 per
  15 minutes). The client IP comes from `X-Forwarded-For`, so keep the app behind your reverse
  proxy and do not expose port 3000 directly.

### Updating

```bash
git pull
docker compose up -d --build
docker compose build notion   # only if you use the Notion tools
docker image prune -f
```

A release may add a Notion property (the roadmap names it). Run `notion:doctor` after updating
to see if your database needs it.

## Without Docker

```bash
pnpm install --frozen-lockfile
pnpm build
FEED_BACKEND=notion NOTION_TOKEN=... NOTION_DATABASE_ID=... \
  APP_PASSWORD=... SESSION_SECRET=... pnpm start:standalone   # port 3000
```

## Agent-assisted deployment

If an AI agent manages your server, [`deploy-with-an-agent.md`](deploy-with-an-agent.md) has the
steps for you and a prompt to send it. Secrets stay out of the chat.
