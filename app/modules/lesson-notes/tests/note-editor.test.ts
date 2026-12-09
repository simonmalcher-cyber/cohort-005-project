import { describe, expect, it } from "vitest";
import { MAX_NOTE_LENGTH } from "~/lib/notes";
import { describeNoteEditor, isSaveShortcut } from "../index";

const idle = { saving: false, error: undefined };

describe("describeNoteEditor", () => {
  it("is empty and cannot save before the Student writes anything", () => {
    const view = describeNoteEditor({ ...idle, draft: "", savedBody: null });
    expect(view).toMatchObject({ status: "empty", canSave: false });
  });

  it("treats whitespace alone as empty", () => {
    const view = describeNoteEditor({
      ...idle,
      draft: "  \n ",
      savedBody: null,
    });
    expect(view).toMatchObject({ status: "empty", canSave: false, length: 0 });
  });

  it("has unsaved changes once the Student writes a first note", () => {
    const view = describeNoteEditor({
      ...idle,
      draft: "Types!",
      savedBody: null,
    });
    expect(view).toMatchObject({ status: "unsaved", canSave: true, length: 6 });
  });

  it("is saved when the draft matches the saved note", () => {
    const view = describeNoteEditor({
      ...idle,
      draft: "Types!",
      savedBody: "Types!",
    });
    expect(view).toMatchObject({ status: "saved", canSave: false });
  });

  it("ignores surrounding whitespace the server trims away", () => {
    const view = describeNoteEditor({
      ...idle,
      draft: "  Types!\n",
      savedBody: "Types!",
    });
    expect(view).toMatchObject({ status: "saved", canSave: false, length: 6 });
  });

  it("has unsaved changes when the draft differs from the saved note", () => {
    const view = describeNoteEditor({
      ...idle,
      draft: "Types!!",
      savedBody: "Types!",
    });
    expect(view).toMatchObject({ status: "unsaved", canSave: true });
  });

  it("cannot save a cleared note, because the server would reject it", () => {
    const view = describeNoteEditor({
      ...idle,
      draft: "",
      savedBody: "Types!",
    });
    expect(view).toMatchObject({ status: "unsaved", canSave: false });
  });

  it("allows a note of exactly the limit", () => {
    const draft = "a".repeat(MAX_NOTE_LENGTH);
    const view = describeNoteEditor({ ...idle, draft, savedBody: null });
    expect(view).toMatchObject({ overLimit: false, canSave: true });
  });

  it("refuses a note over the limit", () => {
    const draft = "a".repeat(MAX_NOTE_LENGTH + 1);
    const view = describeNoteEditor({ ...idle, draft, savedBody: null });
    expect(view).toMatchObject({
      status: "unsaved",
      overLimit: true,
      canSave: false,
      length: MAX_NOTE_LENGTH + 1,
      limit: MAX_NOTE_LENGTH,
    });
  });

  it("is saving while a save is in flight, and cannot save twice", () => {
    const view = describeNoteEditor({
      draft: "Types!",
      savedBody: null,
      saving: true,
      error: undefined,
    });
    expect(view).toMatchObject({ status: "saving", canSave: false });
  });

  it("reports the server's error until the Student saves again", () => {
    const view = describeNoteEditor({
      draft: "Types!",
      savedBody: null,
      saving: false,
      error: "Nope",
    });
    expect(view).toMatchObject({ status: "error", canSave: true });
  });
});

describe("isSaveShortcut", () => {
  it("saves on Ctrl+Enter and Cmd+Enter", () => {
    expect(
      isSaveShortcut({ key: "Enter", ctrlKey: true, metaKey: false })
    ).toBe(true);
    expect(
      isSaveShortcut({ key: "Enter", ctrlKey: false, metaKey: true })
    ).toBe(true);
  });

  it("leaves a plain Enter for a new line", () => {
    expect(
      isSaveShortcut({ key: "Enter", ctrlKey: false, metaKey: false })
    ).toBe(false);
  });

  it("ignores other keys with a modifier", () => {
    expect(isSaveShortcut({ key: "s", ctrlKey: true, metaKey: true })).toBe(
      false
    );
  });
});
