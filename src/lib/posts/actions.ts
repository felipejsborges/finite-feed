"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { isAuthorized } from "@/lib/auth/guard";
import { POSTS_TAG } from "./queries";
import { getPostRepository } from "./repository";
import { VERDICTS } from "./types";

const setVerdictInput = z.object({
  postId: z.string().trim().min(1).max(64),
  /** null sends the post back to the feed ("undo"). */
  verdict: z.enum(VERDICTS).nullable(),
});

export type SetVerdictInput = z.input<typeof setVerdictInput>;
export type ActionResult = { ok: true } | { ok: false; error: string };

/** Server Actions are reachable by direct POST: check the session and validate everything. */
export async function setVerdict(input: SetVerdictInput): Promise<ActionResult> {
  if (!(await isAuthorized())) return { ok: false, error: "Your session has ended. Reload the page to sign in again." };

  const parsed = setVerdictInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input" };

  try {
    await getPostRepository().setVerdict(parsed.data.postId, parsed.data.verdict);
  } catch (error) {
    console.error("setVerdict failed", error);
    return { ok: false, error: "Could not save. Try again." };
  }

  updateTag(POSTS_TAG);
  return { ok: true };
}
