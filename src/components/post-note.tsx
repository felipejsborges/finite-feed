"use client";

import { NotebookPenIcon } from "lucide-react";
import { useId, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveNote } from "@/lib/posts/actions";
import { NOTE_MAX_LENGTH, type Post } from "@/lib/posts/types";

const SAVE_FAILED = "Couldn't save. Check your connection, then reload the page.";

interface PostNoteProps {
  post: Pick<Post, "id" | "title" | "note">;
  /** Shown at the start of the button row, e.g. "Show full text". */
  leading?: ReactNode;
}

/** The post's note (if any) and a button that opens an editor for it. */
export function PostNote({ post, leading }: PostNoteProps) {
  const [note, setNote] = useState(post.note);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, startSaving] = useTransition();
  const fieldId = useId();

  function edit() {
    setDraft(note ?? "");
    setOpen(true);
  }

  function save() {
    startSaving(async () => {
      const next = draft.trim() || null;
      const result = await saveNote({ postId: post.id, note: draft }).catch(() => ({
        ok: false as const,
        error: SAVE_FAILED,
      }));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setNote(next);
      setOpen(false);
      toast(next ? "Note saved" : "Note removed", { description: post.title });
    });
  }

  return (
    <div className="flex flex-col gap-2">
      {note ? (
        <button
          type="button"
          onClick={edit}
          aria-label={`Your note: ${note}. Edit note`}
          className="line-clamp-2 rounded-r-lg border-l-3 border-primary bg-muted/60 px-3 py-1.5 text-left text-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {note}
        </button>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <div>{leading}</div>
        <Button variant="ghost" size="sm" onClick={edit} className="text-primary">
          <NotebookPenIcon />
          {note ? "Edit note" : "Add note"}
        </Button>
      </div>

      <Dialog open={open} onOpenChange={(next) => !saving && setOpen(next)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{note ? "Edit note" : "Add note"}</DialogTitle>
            <DialogDescription className="line-clamp-2">{post.title}</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor={fieldId}>Note</Label>
              <Textarea
                id={fieldId}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                    event.preventDefault();
                    save();
                  }
                }}
                maxLength={NOTE_MAX_LENGTH}
                placeholder="An idea, or something to consider later"
                autoFocus
                className="max-h-[50dvh] min-h-32 font-reading text-base"
              />
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={saving}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save note"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
