# Notion setup

Finite Feed reads and writes one Notion database. You need a free Notion account.

## 1. Create an integration

1. Open <https://www.notion.so/profile/integrations> and create a new **internal** integration.
2. Give it **Read content** and **Update content** capabilities. It needs no user information.
3. Copy the **Internal Integration Secret**. This is `NOTION_TOKEN`.

## Shortcut: steps 2 to 4 with one command

If you have the repository and ran `pnpm install`, the app can create the database for you.

1. In the integration's settings, also give it **Insert content**.
2. Put the token in `.env.local`: `NOTION_TOKEN=...`
3. Share the page that should hold the feed with the integration (create an empty one if you
   like): in the integration's **Content access** tab, choose **Edit access** and pick the page.
   Or, on the page in Notion, click **•••** → **Connections** and add your integration.
4. Run:

   ```bash
   pnpm notion:setup
   ```

   It creates a "Feed" database (rename it with `--title`) with one sample post in the page you
   shared, and prints the `NOTION_DATABASE_ID=...` line to add to `.env.local`. Then go to step 5.
   If the integration can see several pages, it lists them: run it again with the link of the one
   to use, `pnpm notion:setup "https://www.notion.so/..."`. It stops if `NOTION_DATABASE_ID` is
   already set; add `--replace` to create a new database anyway.

## 2. Create the database

Create a full-page database (any name, e.g. "Feed") with these properties.
Names and types must match exactly; they are defined in `src/lib/posts/notion-schema.ts`.

| Property      | Type         | Required | Notes                                                       |
| ------------- | ------------ | -------- | ----------------------------------------------------------- |
| `Title`       | Title        | yes      | Rename the default "Name" column to `Title`.                |
| `URL`         | URL          | no       | Link to the original content.                               |
| `Links`       | Text         | no       | More links (sources, references), one per line.             |
| `Summary`     | Text         | no       | A few lines shown on the card.                              |
| `Source`      | Select       | no       | e.g. the blog or newsletter name.                           |
| `Tags`        | Multi-select | no       |                                                             |
| `Image`       | URL          | no       | Card image. If empty, the page cover is used.               |
| `Published`   | Date         | yes      | Feed is sorted by this, newest first. Can be empty.         |
| `Status`      | Select       | yes      | Options: `Liked`, `Disliked`, `Read`. Empty means unread.   |
| `Reviewed At` | Date         | yes      | Set by the app when you give a verdict. Leave it empty.     |
| `Notes`       | Text         | no       | Your notes on a post, written in the app. Needed to save notes. |

Optional properties can be left out; the app shows nothing for them.

Cards list the `URL` and every web address in `Links` (typed out, or text you linked in Notion),
and turn web addresses in `Summary` into links.

## 3. Connect the integration to the database

Open the database page, click **•••** (top right) → **Connections** → add your integration.
Without this step the API answers "object not found".

## 4. Copy the database ID

From the database URL `https://www.notion.so/<workspace>/<DATABASE_ID>?v=<view>`, copy the
32-character `DATABASE_ID` (before `?v=`). This is `NOTION_DATABASE_ID`. Pasting the whole
link works too: the app reads the ID from it.

## 5. Configure the app

```bash
cp .env.example .env.local   # for `pnpm dev`; use .env for docker compose
```

Set `FEED_BACKEND=notion`, `NOTION_TOKEN` and `NOTION_DATABASE_ID`. Check the setup, then start the app:

```bash
pnpm notion:doctor   # checks the token, the connection and every property, and says what to fix
pnpm dev
```

## Filling the feed

Anything that creates rows in the database works: adding them by hand, the Notion web clipper,
an automation (Zapier, Make, n8n, an RSS bridge) or an AI agent that collects articles for you.
New rows appear in the app within a few minutes (reads are cached; see `src/lib/posts/queries.ts`).

## When the feed doesn't load

The feed and Library say what went wrong in place of posts, and the server log has the full error.
`pnpm notion:doctor` gives the same answers, plus a check of each property.

| The app says | Fix |
| --- | --- |
| Finish setting up the app | It lists each missing or invalid environment variable. Fix them in your env file and restart the app. |
| Notion didn't accept the token | `NOTION_TOKEN` is wrong or the integration was deleted. Copy the secret again from step 1. |
| Can't open your Notion database | `NOTION_DATABASE_ID` is wrong, or the database isn't shared with the integration (step 3). |
| Your Notion database is missing expected properties | A property is missing, renamed or of another type. Compare it with the table in step 2. |
| Notion isn't responding | Notion is down, rate-limiting, or the server can't reach `api.notion.com`. Try again later. |
