# Deploy with an AI agent

If an AI agent manages your server (one with shell access, such as a self-hosted agent on a VPS),
it can do the deployment in [`deployment.md`](deployment.md) for you. You do the few steps that
need your accounts; the agent does the rest. Secrets never pass through the chat.

## 1. Before you send the prompt (you, about 10 minutes)

1. **Domain.** Pick a subdomain for the app (e.g. `feed.example.com`). At your DNS provider, add an
   `A` record pointing it at the server's IPv4 address (and an `AAAA` record if the server has IPv6).
2. **Notion integration.** Open <https://www.notion.so/profile/integrations>, create an
   **internal** integration, and give it **Read content**, **Update content** and
   **Insert content**. Keep the page open: you'll copy its **Internal Integration Secret** later.
3. **Where the posts live.** Either:
   - let the agent create the database: in Notion, choose or create the page that should hold
     the feed, click **•••** → **Connections**, add your integration, and copy the page's link; or
   - use a database you already set up with [`notion-setup.md`](notion-setup.md) (connected to
     the integration the same way), and copy its link.
4. **Password.** Choose the password you'll type to open the app.

## 2. The prompt

Fill in the two values at the top, then send it to your agent.

````markdown
Deploy Finite Feed on this server.

- Domain: <feed.example.com>
- Notion: <link to the Notion PAGE where you should create the database, or to my existing DATABASE>

Finite Feed is a self-hosted web app: a Next.js server in one Docker container, with a Notion
database as its storage. Repository: https://github.com/felipejsborges/finite-feed
Read docs/deployment.md in it before you start; it is the reference for every step.

## Rules

- Secrets: NOTION_TOKEN, APP_PASSWORD and SESSION_SECRET. Never print them, echo them, put them
  in a command line, commit them, or repeat them to me. Check that one is set with
  `grep -c '^NAME=.' .env`, never by showing the file. If I send you one in chat, write it into
  .env without repeating it.
- Don't touch other sites or services on this server. If you must change a shared config (the
  reverse proxy), back it up first, validate it before reloading, and tell me exactly what you
  changed.
- Don't open port 3000 to the internet, and don't change the firewall. The app must be reachable
  only through the reverse proxy over HTTPS.
- If something is unclear or a step fails twice, stop and ask me.

## Steps

1. Look before you change anything, and tell me what you found: the OS, free memory and disk
   (the image build needs about 2 GB of RAM; tell me if there's less and suggest swap), whether
   Docker and the Compose plugin are installed, what listens on ports 80 and 443 and how HTTPS is
   handled today (Caddy, Nginx, Traefik, a control panel...), and whether port 3000 is free.
   Check that the domain resolves to this server: `dig +short <domain>`.
2. Install Docker and the Compose plugin only if they're missing, from Docker's official
   repository.
3. Clone the repository to the place where this server keeps apps (or /opt/finite-feed), and
   work in that folder from now on.
4. Create .env from .env.example with permissions 600. Set FEED_BACKEND=notion, and
   SESSION_SECRET to the output of `openssl rand -base64 32` (write it straight into the file).
   If port 3000 is taken, set HOST_PORT to a free port. Then ask me to fill in NOTION_TOKEN and
   APP_PASSWORD myself over SSH (give me the exact `nano` command for the file), and wait until
   I say it's done. Check both are set, without showing them.
5. Notion database:
   - If I gave you a page link, run
     `docker compose run --rm notion notion:setup "<page link>"`. It creates the database and
     prints a NOTION_DATABASE_ID=... line: put that line in .env.
   - If I gave you a database link, set NOTION_DATABASE_ID to that link (the app reads the ID
     from it).
   Then run `docker compose run --rm notion notion:doctor`. It must end with no problems ("✗").
   If it reports one, show me its message: it says what to fix, and some fixes are mine to make
   in Notion.
6. Start the app: `docker compose up -d --build`. Wait until `docker compose ps` shows it
   healthy, then check `curl -s http://127.0.0.1:${HOST_PORT:-3000}/api/health` returns
   {"status":"ok"}.
7. HTTPS: route the domain to 127.0.0.1:<HOST_PORT> with the reverse proxy this server already
   uses, with a certificate from Let's Encrypt (or the proxy's usual way). If there is no reverse
   proxy, install Caddy and use the Caddyfile example in docs/deployment.md. Keep the proxy's
   X-Forwarded-For header: the app uses it to rate-limit sign-in attempts.
8. Verify from this server:
   - `curl -sI https://<domain>/` answers 307 with `location: /login`
   - `curl -s https://<domain>/api/health` returns {"status":"ok"}
   - port 3000 (or HOST_PORT) listens only on 127.0.0.1 (`ss -ltnp`)
9. Report: the URL, the folder you installed into, everything you changed outside it (packages,
   proxy config, swap), and the exact commands to update the app later (from docs/deployment.md).
   Then ask me to open the URL, sign in, give a post a verdict, and check it in Notion.
````

## 3. After the agent reports (you)

1. Open the URL and sign in with your password.
2. Like a post, add a note, and check that the row in Notion shows the new `Status`,
   `Reviewed At` and `Notes`.
3. Start filling the database however you like: by hand, the Notion web clipper, an RSS
   automation, or an agent that collects articles for you (see [`notion-setup.md`](notion-setup.md)
   for the properties to fill).

To update later, ask the agent to run the update commands in [`deployment.md`](deployment.md).
