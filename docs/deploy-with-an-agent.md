# Deploy with an AI agent

If an AI agent manages your server (one with shell access, such as a self-hosted agent on a VPS),
it can do the whole deployment in [`deployment.md`](deployment.md): the domain, HTTPS, the Notion
database and the app. You only create a Notion integration, then send one prompt.

## 1. Notion (you, about 3 minutes)

1. In Notion, create an empty page for the feed, e.g. "Finite Feed". The agent creates the
   database inside it.
2. Open <https://www.notion.so/profile/integrations> and create an **internal** integration with
   **Read content**, **Update content** and **Insert content**.
3. In the integration's **Content access** tab, choose **Edit access** and pick that page.
   (Or, on the page in Notion: **•••** → **Connections** → add the integration.)
4. Copy the integration's **Internal Integration Secret**.

## 2. Send the prompt

Fill in the three lines at the top and send it to your agent.

- **Notion secret**: the secret from step 4.
- **App password**: the password you'll type to open the app. Leave it empty and the agent makes
  one and tells you once.
- **Domain**: a domain or subdomain you own, e.g. `feed.example.com`. Leave it empty and the agent
  uses an address that already points at your server.

The secret and password end up in your chat history with the agent. If you'd rather keep them out,
leave them empty: the agent then asks you to type them into the server's `.env` file over SSH.

````markdown
Deploy Finite Feed on this server, end to end.

- Notion secret: <paste the Internal Integration Secret, or leave empty>
- App password: <a password, or leave empty>
- Domain: <feed.example.com, or leave empty>

Finite Feed is a self-hosted web app: a Next.js server in one Docker container, with a Notion
database as its storage. Repository: https://github.com/felipejsborges/finite-feed
Read docs/deployment.md in it before you start; it is the reference for every step.

## Rules

- Secrets: the Notion secret, the app password and SESSION_SECRET. Keep them only in the app's
  .env file (permissions 600). Write them with your file tool, not with echo or on a command line.
  Never print them, commit them, repeat them to me, or save them in your memory, notes or skills.
  Check that one is set with `grep -c '^NAME=.' .env`, never by showing the file.
- Don't touch other sites or services on this server. If you must change a shared config (the
  reverse proxy, DNS), back it up or note its current state first, validate it before applying,
  and tell me exactly what you changed.
- Don't open the app's port to the internet, and don't change the firewall. The app must be
  reachable only through the reverse proxy over HTTPS.
- If something is unclear or a step fails twice, stop and ask me.

## Steps

1. Look before you change anything, and tell me what you found: the OS, free memory and disk
   (the image build needs about 2 GB of RAM; if there's less, suggest adding swap and wait for
   my answer), whether Docker and the Compose plugin are installed, what listens on ports 80 and
   443 and how HTTPS is handled today (Caddy, Nginx, Traefik, a control panel...), whether port
   3000 is free, and the server's public IPv4 and IPv6 addresses and hostname.
2. Choose the address:
   - If I gave a domain and it already resolves to this server (`dig +short`), use it.
   - If I gave a domain that doesn't resolve here yet: if you can manage its DNS (for example
     through my hosting or DNS provider's API or tools you already have access to), add an A
     record to this server's IPv4 (and AAAA for IPv6, if the server has one). Otherwise tell me
     the exact records to add, and wait until they resolve.
   - If I gave no domain: use the server's own public hostname if it resolves to this server and
     no other site uses it (hosting providers usually give VPSs one). Otherwise use
     `<IPv4 with dots replaced by dashes>.sslip.io`, a free DNS name that resolves to that IP.
   Tell me which address you chose and why.
3. Install Docker and the Compose plugin only if they're missing, from Docker's official
   repository.
4. Clone the repository to the place where this server keeps apps (or /opt/finite-feed), and
   work in that folder from now on.
5. Create .env from .env.example, with permissions 600:
   - FEED_BACKEND=notion
   - SESSION_SECRET: the output of `openssl rand -base64 32`, written straight into the file
   - HOST_PORT: a free port, if 3000 is taken
   - NOTION_TOKEN: the Notion secret
   - APP_PASSWORD: my password. If I left it empty, generate a strong one (e.g. 4 random words
     and a number) and tell me it once, in your final report
   If I left the Notion secret empty, ask me to type NOTION_TOKEN (and APP_PASSWORD, if I left it
   empty too and want my own) into .env myself over SSH. Give me the exact command, and wait.
6. Create the Notion database: `docker compose run --rm notion notion:setup`. It finds the page
   I shared with the integration and creates the database there, then prints a
   NOTION_DATABASE_ID=... line: put that line in .env. If it says the integration can see no
   page, or several, tell me its message and wait: the fix is mine to make in Notion. Run it only
   once; it refuses to run again when NOTION_DATABASE_ID is set.
   Then run `docker compose run --rm notion notion:doctor`. It must report no problems ("✗").
7. Start the app: `docker compose up -d --build`. Wait until `docker compose ps` shows it
   healthy, then check `curl -s http://127.0.0.1:<HOST_PORT>/api/health` returns
   {"status":"ok"}.
8. HTTPS: route the address to 127.0.0.1:<HOST_PORT> with the reverse proxy this server already
   uses, with a certificate from Let's Encrypt (or the proxy's usual way). If there is no reverse
   proxy, install Caddy and use the Caddyfile example in docs/deployment.md. Keep the
   X-Forwarded-For header: the app uses it to rate-limit sign-in attempts.
9. Verify from this server:
   - `curl -sI https://<address>/` answers 307 with `location: /login`
   - `curl -s https://<address>/api/health` returns {"status":"ok"}
   - the app's port listens only on 127.0.0.1 (`ss -ltnp`)
10. Report: the URL, the password if you generated it, the folder you installed into,
    everything you changed outside it (packages, proxy config, DNS records, swap), and how to
    update the app later (from docs/deployment.md). Then ask me to open the URL, sign in, like a
    post and add a note, and check that the row in Notion shows them.
````

## 3. After the agent reports (you)

1. Open the URL and sign in.
2. Like the sample post and add a note. In Notion, its row should show the new `Status`,
   `Reviewed At` and `Notes`.
3. Fill the database however you like: by hand, the Notion web clipper, an RSS automation, or an
   agent that collects articles for you (see [`notion-setup.md`](notion-setup.md) for the
   properties to fill).

To update later, ask the agent to run the update commands in [`deployment.md`](deployment.md).
