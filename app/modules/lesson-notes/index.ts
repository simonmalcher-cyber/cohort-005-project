import {
  describeNoteEditor as describe,
  isSaveShortcut as isShortcut,
  type KeyChord,
  type NoteEditorState,
  type NoteEditorView,
} from "./lib/note-editor";

export type {
  KeyChord,
  NoteEditorState,
  NoteEditorStatus,
  NoteEditorView,
} from "./lib/note-editor";

/**
 * What the Lesson page's Note editor shows for a draft: whether it can be
 * saved, whether it has unsaved changes, and how close it is to the limit.
 * Mirrors the rules `saveNote` enforces, so the button never offers a save
 * the server will refuse.
 */
export function describeNoteEditor(state: NoteEditorState): NoteEditorView {
  return describe(state);
}

/** Ctrl+Enter or Cmd+Enter saves the Note; a plain Enter is a new line. */
export function isSaveShortcut(chord: KeyChord): boolean {
  return isShortcut(chord);
}
