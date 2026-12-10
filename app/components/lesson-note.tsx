import { useState } from "react";
import { Link, useFetcher } from "react-router";
import { CheckCircle2, Lock, NotebookPen } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Textarea } from "~/components/ui/textarea";
import { cn, formatRelativeTime } from "~/lib/utils";
import {
  describeNoteEditor,
  isSaveShortcut,
  type NoteEditorView,
} from "~/modules/lesson-notes";

export type LessonNoteData = { body: string; updatedAt: string } | null;

/**
 * The Student's private Note on a Lesson. Laid out like the Questions &
 * Discussion card below it, so the two read as one part of the page.
 */
export function LessonNote({ note }: { note: LessonNoteData }) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const [draft, setDraft] = useState(note?.body ?? "");
  const view = describeNoteEditor({
    draft,
    savedBody: note?.body ?? null,
    saving: fetcher.state !== "idle",
    error: fetcher.data?.error,
  });

  return (
    <Card className="mb-8 py-0">
      <CardContent className="p-6">
        <div className="mb-4 flex items-center gap-2">
          <NotebookPen className="size-5 text-primary" />
          <h2 className="text-xl font-semibold">Your notes</h2>
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
            <Lock className="size-3" />
            Only you can see these
          </span>
        </div>

        <fetcher.Form method="post" className="space-y-2">
          <input type="hidden" name="intent" value="save-note" />
          <Textarea
            name="body"
            rows={5}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (!isSaveShortcut(event)) return;
              event.preventDefault();
              if (view.canSave) event.currentTarget.form?.requestSubmit();
            }}
            placeholder="Jot down what you want to remember from this lesson..."
            aria-label="Your notes"
            className="min-h-28 resize-y"
          />

          <NoteFooter
            view={view}
            error={fetcher.data?.error}
            updatedAt={note?.updatedAt}
          />
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}

function NoteFooter({
  view,
  error,
  updatedAt,
}: {
  view: NoteEditorView;
  error: string | undefined;
  updatedAt: string | undefined;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={!view.canSave}>
          {view.status === "saving" ? "Saving..." : "Save note"}
        </Button>
        <NoteStatus view={view} error={error} updatedAt={updatedAt} />
        <span
          className={cn(
            "ml-auto text-xs",
            view.overLimit ? "text-destructive" : "text-muted-foreground"
          )}
        >
          {view.length} / {view.limit}
        </span>
      </div>

      <p className="text-xs text-muted-foreground">
        Press Ctrl+Enter (⌘+Enter on Mac) to save. Find all your notes on the{" "}
        <Link to="/saved" className="underline hover:text-foreground">
          Saved page
        </Link>
        .
      </p>
    </>
  );
}

function NoteStatus({
  view,
  error,
  updatedAt,
}: {
  view: NoteEditorView;
  error: string | undefined;
  updatedAt: string | undefined;
}) {
  switch (view.status) {
    case "error":
      return <span className="text-sm text-destructive">{error}</span>;
    case "unsaved":
      return (
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-amber-500" />
          Unsaved changes
        </span>
      );
    case "saved":
      return (
        <span
          suppressHydrationWarning
          className="inline-flex items-center gap-1 text-xs text-muted-foreground"
        >
          <CheckCircle2 className="size-3.5 text-green-600" />
          Saved
          {updatedAt && ` · edited ${formatRelativeTime(updatedAt)}`}
        </span>
      );
    default:
      return null;
  }
}
