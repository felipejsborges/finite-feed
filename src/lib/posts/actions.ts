"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { isAuthorized } from "@/lib/auth/guard";
import { POSTS_TAG } from "./queries";
import { getPostRepository } from "./repository";
import { NOTE_MAX_LENGTH, VERDICTS } from "./types";

const setVerdictInput = z.object({
  postId: z.string().trim().min(1).max(64),
  /** null sends the post back to the feed ("undo"). */
  verdict: z.enum(VERDICTS).nullable(),
});

const saveNoteInput = z.object({
  postId: z.string().trim().min(1).max(64),
  /** An empty note clears it. */
  note: z.string().max(NOTE_MAX_LENGTH).transform((note) => note.trim() || null),
});

export type SetVerdictInput = z.input<typeof setVerdictInput>;
export type SaveNoteInput = z.input<typeof saveNoteInput>;
export type ActionResult = { ok: true } | { ok: false; error: string };

const SESSION_ENDED = "Your session has ended. Reload the page to sign in again.";
const NO_NOTES_PROPERTY =
  'Couldn\'t save the note: your Notion database needs a Text property named "Notes".';

/** Server Actions are reachable by direct POST: check the session and validate everything. */
export async function setVerdict(input: SetVerdictInput): Promise<ActionResult> {
  if (!(await isAuthorized())) return { ok: false, error: SESSION_ENDED };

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

/** Replace a post's note (an empty note clears it). */
export async function saveNote(input: SaveNoteInput): Promise<ActionResult> {
  if (!(await isAuthorized())) return { ok: false, error: SESSION_ENDED };

  const parsed = saveNoteInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: `Notes can be up to ${NOTE_MAX_LENGTH.toLocaleString("en")} characters.` };
  }

  try {
    await getPostRepository().setNote(parsed.data.postId, parsed.data.note);
  } catch (error) {
    console.error("saveNote failed", error);
    // Notion answers validation_error when the database has no Notes property.
    const code = (error as { code?: unknown } | null)?.code;
    return { ok: false, error: code === "validation_error" ? NO_NOTES_PROPERTY : "Could not save. Try again." };
  }

  updateTag(POSTS_TAG);
  return { ok: true };
}
