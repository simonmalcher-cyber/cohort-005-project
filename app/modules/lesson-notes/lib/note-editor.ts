import { MAX_NOTE_LENGTH } from "~/lib/notes";

export type NoteEditorState = {
  draft: string;
  /** The body the server holds, or null before the first save. */
  savedBody: string | null;
  saving: boolean;
  error: string | undefined;
};

export type NoteEditorStatus =
  | "empty"
  | "unsaved"
  | "saving"
  | "saved"
  | "error";

export type NoteEditorView = {
  status: NoteEditorStatus;
  canSave: boolean;
  /** Characters the server will count: the draft without surrounding whitespace. */
  length: number;
  limit: number;
  overLimit: boolean;
};

export function describeNoteEditor(state: NoteEditorState): NoteEditorView {
  // saveNote trims before it stores, so compare and count what it would keep.
  const body = state.draft.trim();
  const length = body.length;
  const overLimit = length > MAX_NOTE_LENGTH;
  const dirty = body !== (state.savedBody ?? "");

  const status: NoteEditorStatus = state.saving
    ? "saving"
    : state.error
      ? "error"
      : dirty
        ? "unsaved"
        : state.savedBody === null
          ? "empty"
          : "saved";

  const canSave = !state.saving && length > 0 && !overLimit && dirty;

  return { status, canSave, length, limit: MAX_NOTE_LENGTH, overLimit };
}

export type KeyChord = { key: string; ctrlKey: boolean; metaKey: boolean };

export function isSaveShortcut(chord: KeyChord): boolean {
  return chord.key === "Enter" && (chord.ctrlKey || chord.metaKey);
}
