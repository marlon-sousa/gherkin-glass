// Adapter: the note dialog port over the page's dialog and the buttons in its notes, as dom_feature_page.tsx and dom_feature_parts.tsx draw them.

import type { NoteDialog, Opener } from "../ports/note_dialog.ts";

export class DomNoteDialog implements NoteDialog {
  private constructor(
    private readonly dialog: HTMLDialogElement,
    private readonly openers: HTMLButtonElement[],
  ) {}

  /** Null on a page without the dialog, where no block's file writes another keyword, but for the elements `left` says the page left. */
  static of(document: Document, left: (element: Element) => boolean = () => false): DomNoteDialog | null {
    const dialog = [...document.querySelectorAll<HTMLDialogElement>("dialog#ghg_note_dialog")].find((element) => !left(element));
    const openers = [...document.querySelectorAll<HTMLButtonElement>("button.ghg-note-opener")].filter((element) => !left(element));
    return dialog ? new DomNoteDialog(dialog, openers) : null;
  }

  onOpen(handler: (opener: Opener) => void): void {
    this.openers.forEach((button) => button.addEventListener("click", () => handler(button)));
  }

  open(): void {
    this.dialog.showModal();
    this.dialog.focus();
  }

  onClose(handler: () => void): void {
    this.dialog.addEventListener("close", handler);
  }
}
