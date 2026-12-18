import type { Post, PostList, PostRepository, Verdict } from "./types";

function seed(): Post[] {
  const base = {
    url: null,
    links: [],
    imageUrl: null,
    status: "unread",
    reviewedAt: null,
    note: null,
    editUrl: null,
  } satisfies Partial<Post>;
  return [
    {
      ...base,
      id: "demo-1",
      title: "Welcome to Finite Feed",
      imageUrl: "/demo/welcome.svg",
      summary:
        "This is demo data held in memory. Like, dislike or mark posts as read; when the feed is empty, you're done for the day.",
      source: "Finite Feed",
      tags: ["getting-started"],
      publishedAt: "2026-12-16",
    },
    {
      ...base,
      id: "demo-2",
      title: "Connect your Notion database",
      summary:
        "Set FEED_BACKEND=notion, NOTION_TOKEN and NOTION_DATABASE_ID to read your own posts. See docs/notion-setup.md. Create the token at https://www.notion.so/profile/integrations.",
      url: "https://developers.notion.com/",
      links: ["https://www.notion.so/profile/integrations", "https://developers.notion.com/reference/intro"],
      source: "Docs",
      tags: ["setup", "notion"],
      publishedAt: "2026-12-15",
    },
    {
      ...base,
      id: "demo-3",
      title: "Fill the feed however you like",
      // Long on purpose: shows how a post longer than the screen reads ("Show full text").
      summary: [
        "Anything that writes rows to your Notion database can feed this app. Each row is one post: a title, a link to the original, a few lines of text and, if you like, an image.",
        "By hand: paste a link and a sentence on why it matters. The Notion web clipper does the same from your browser in one click.",
        "With an automation: Zapier, Make or n8n can turn RSS feeds, newsletters or saved links into rows. Give each one a Source so you can tell them apart on the card.",
        "With an AI agent: ask it to collect what's worth your time on a topic each morning, summarise each piece in a paragraph or two, and add the results to the database.",
        "However the posts arrive, the feed ends. Give each one a verdict and it moves to the Library. Add a note when a post sparks an idea or something to come back to.",
      ].join("\n\n"),
      source: "Docs",
      tags: ["ideas"],
      publishedAt: "2026-12-14",
    },
  ];
}

function byDateDesc(a: string | null, b: string | null): number {
  return (b ?? "").localeCompare(a ?? "");
}

/**
 * In-memory backend for local development and e2e tests.
 * State lives for the life of the server process and resets on restart.
 */
export class DemoPostRepository implements PostRepository {
  private posts: Post[];
  private readonly initialPosts: Post[];

  constructor(
    initialPosts: Post[] = seed(),
    private readonly now: () => Date = () => new Date(),
  ) {
    this.initialPosts = structuredClone(initialPosts);
    this.posts = structuredClone(initialPosts);
  }

  /** Restore the initial posts and verdicts (used by e2e tests via /api/demo/reset). */
  reset(): void {
    this.posts = structuredClone(this.initialPosts);
  }

  async listUnread(): Promise<PostList> {
    const posts = this.posts
      .filter((post) => post.status === "unread")
      .sort((a, b) => byDateDesc(a.publishedAt, b.publishedAt));
    return { posts: structuredClone(posts), hasMore: false };
  }

  async listByVerdict(verdict: Verdict): Promise<PostList> {
    const posts = this.posts
      .filter((post) => post.status === verdict)
      .sort((a, b) => byDateDesc(a.reviewedAt, b.reviewedAt));
    return { posts: structuredClone(posts), hasMore: false };
  }

  async setVerdict(postId: string, verdict: Verdict | null): Promise<void> {
    const post = this.posts.find((candidate) => candidate.id === postId);
    if (!post) throw new Error(`Post not found: ${postId}`);
    post.status = verdict ?? "unread";
    post.reviewedAt = verdict ? this.now().toISOString() : null;
  }

  async setNote(postId: string, note: string | null): Promise<void> {
    const post = this.posts.find((candidate) => candidate.id === postId);
    if (!post) throw new Error(`Post not found: ${postId}`);
    post.note = note;
  }
}
