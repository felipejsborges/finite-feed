"use client";

import {
  BookCheckIcon,
  RotateCcwIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  type LucideIcon,
} from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setVerdict, type ActionResult } from "@/lib/posts/actions";
import { MOVE_TO_FEED_COPY, VERDICT_COPY } from "@/lib/posts/format";
import type { Post, Verdict } from "@/lib/posts/types";

/** A verdict to give, or null to move the post back to the feed. */
export type Choice = Verdict | null;

// Also shown when the session has ended (the proxy answers 401): reloading leads to sign-in.
const SAVE_FAILED = "Couldn't save. Check your connection, then reload the page.";

const CHOICES: Record<Verdict | "feed", { Icon: LucideIcon; action: string; done: string }> = {
  liked: { Icon: ThumbsUpIcon, ...VERDICT_COPY.liked },
  disliked: { Icon: ThumbsDownIcon, ...VERDICT_COPY.disliked },
  read: { Icon: BookCheckIcon, ...VERDICT_COPY.read },
  feed: { Icon: RotateCcwIcon, ...MOVE_TO_FEED_COPY },
};

const copyFor = (choice: Choice) => CHOICES[choice ?? "feed"];

async function save(postId: string, verdict: Choice): Promise<ActionResult> {
  try {
    return await setVerdict({ postId, verdict });
  } catch {
    return { ok: false, error: SAVE_FAILED };
  }
}

/**
 * A list where giving a post a verdict removes it at once (optimistically), saves it,
 * and offers Undo, which restores the status the post had before.
 * If saving fails, the post reappears and an error toast explains why.
 */
export function useVerdictList(posts: Post[]) {
  const [, startTransition] = useTransition();
  const [visiblePosts, hidePost] = useOptimistic(posts, (current, postId: string) =>
    current.filter((post) => post.id !== postId),
  );

  function undo(post: Post) {
    startTransition(async () => {
      const result = await save(post.id, post.status === "unread" ? null : post.status);
      if (!result.ok) toast.error(result.error);
    });
  }

  function decide(post: Post, choice: Choice) {
    startTransition(async () => {
      hidePost(post.id);
      const result = await save(post.id, choice);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast(copyFor(choice).done, {
        description: post.title,
        action: { label: "Undo", onClick: () => undo(post) },
      });
    });
  }

  return { visiblePosts, decide };
}

interface VerdictBarProps {
  choices: Choice[];
  onChoose: (choice: Choice) => void;
}

/** The row of large buttons at the bottom of a post card. */
export function VerdictBar({ choices, onChoose }: VerdictBarProps) {
  return (
    <div
      className="grid divide-x"
      style={{ gridTemplateColumns: `repeat(${choices.length}, minmax(0, 1fr))` }}
    >
      {choices.map((choice) => {
        const { Icon, action } = copyFor(choice);
        return (
          <Button
            key={choice ?? "feed"}
            variant="ghost"
            onClick={() => onChoose(choice)}
            className="h-16 flex-col gap-1.5 rounded-none [&_svg]:text-primary"
          >
            <Icon />
            {action}
          </Button>
        );
      })}
    </div>
  );
}
