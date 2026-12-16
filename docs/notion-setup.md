# Notion setup

Finite Feed reads and writes one Notion database. You need a free Notion account.

## 1. Create an integration

1. Open <https://www.notion.so/profile/integrations> and create a new **internal** integration.
2. Give it **Read content** and **Update content** capabilities. It needs no user information.
3. Copy the **Internal Integration Secret**. This is `NOTION_TOKEN`.

## 2. Create the database

Create a full-page database (any name, e.g. "Feed") with these properties.
Names and types must match exactly; they are defined in `src/lib/posts/notion-schema.ts`.

| Property      | Type         | Required | Notes                                                       |
| ------------- | ------------ | -------- | ----------------------------------------------------------- |
| `Title`       | Title        | yes      | Rename the default "Name" column to `Title`.                |
| `URL`         | URL          | no       | Link to the original content.                               |
| `Summary`     | Text         | no       | A few lines shown on the card.                              |
| `Source`      | Select       | no       | e.g. the blog or newsletter name.                           |
| `Tags`        | Multi-select | no       |                                                             |
| `Image`       | URL          | no       | Card image. If empty, the page cover is used.               |
| `Published`   | Date         | no       | Feed is sorted by this, newest first.                       |
| `Status`      | Select       | yes      | Options: `Liked`, `Disliked`, `Read`. Empty means unread.   |
| `Reviewed At` | Date         | yes      | Set by the app when you give a verdict. Leave it empty.     |

Optional properties can be left out; the app shows nothing for them.

## 3. Connect the integration to the database

Open the database page, click **•••** (top right) → **Connections** → add your integration.
Without this step the API answers "object not found".

## 4. Copy the database ID

From the database URL `https://www.notion.so/<workspace>/<DATABASE_ID>?v=<view>`, copy the
32-character `DATABASE_ID` (before `?v=`). This is `NOTION_DATABASE_ID`.

## 5. Configure the app

```bash
cp .env.example .env.local   # for `pnpm dev`; use .env for docker compose
```

Set `FEED_BACKEND=notion`, `NOTION_TOKEN` and `NOTION_DATABASE_ID`, then run `pnpm dev`.

## Filling the feed

Anything that creates rows in the database works: adding them by hand, the Notion web clipper,
an automation (Zapier, Make, n8n, an RSS bridge) or an AI agent that collects articles for you.
New rows appear in the app within a few minutes (reads are cached; see `src/lib/posts/queries.ts`).

## When the feed doesn't load

The feed and Library say what went wrong in place of posts, and the server log has the full error.

| The app says | Fix |
| --- | --- |
| Finish setting up the app | It lists each missing or invalid environment variable. Fix them in your env file and restart the app. |
| Notion didn't accept the token | `NOTION_TOKEN` is wrong or the integration was deleted. Copy the secret again from step 1. |
| Can't open your Notion database | `NOTION_DATABASE_ID` is wrong, or the database isn't shared with the integration (step 3). |
| Your Notion database is missing expected properties | A property is missing, renamed or of another type. Compare it with the table in step 2. |
| Notion isn't responding | Notion is down, rate-limiting, or the server can't reach `api.notion.com`. Try again later. |
