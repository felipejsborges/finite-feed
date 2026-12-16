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
docker compose up -d --build
curl -I http://127.0.0.1:3000   # expect HTTP 200
```

The container listens on `127.0.0.1:3000` only (set `HOST_PORT` in `.env` to change it).
Secrets are read at runtime from `.env`; they are never baked into the image.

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
docker image prune -f
```

## Without Docker

```bash
pnpm install --frozen-lockfile
pnpm build
FEED_BACKEND=notion NOTION_TOKEN=... NOTION_DATABASE_ID=... \
  APP_PASSWORD=... SESSION_SECRET=... pnpm start:standalone   # port 3000
```

## Agent-assisted deployment

If an AI agent manages your server, give it this repository URL, the secrets out of band
(never in chat logs you share), and this document. A tailored prompt for the maintainer's
own setup is written in milestone M6 of `docs/roadmap.md`.
