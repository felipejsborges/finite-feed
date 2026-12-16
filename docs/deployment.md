# Deployment

Finite Feed is a single Node.js server with no database of its own: Notion is the database.
Any host that runs Docker or Node.js 22+ works.

## Docker Compose (VPS)

Requirements: Docker with the Compose plugin, a domain or subdomain pointing at the server,
and a reverse proxy for HTTPS.

```bash
git clone https://github.com/<owner>/finite-feed.git
cd finite-feed
cp .env.example .env        # fill in NOTION_TOKEN and NOTION_DATABASE_ID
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

> Until milestone M4 (access protection) ships, anyone who finds the URL can read the feed and
> change verdicts. Keep the deployment private (VPN, IP allow-list, or proxy basic auth) until then.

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
FEED_BACKEND=notion NOTION_TOKEN=... NOTION_DATABASE_ID=... pnpm start:standalone   # port 3000
```

## Agent-assisted deployment

If an AI agent manages your server, give it this repository URL, the secrets out of band
(never in chat logs you share), and this document. A tailored prompt for the maintainer's
own setup is written in milestone M6 of `docs/roadmap.md`.
