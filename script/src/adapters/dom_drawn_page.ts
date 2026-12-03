// Adapter: the drawn page port over the `main` of a shell, through the adapters of each part it finds there.

import type { DomCanvas } from "./dom_canvas.tsx";
import { DomBackgrounds } from "./dom_backgrounds.ts";
import { DomNoteDialog } from "./dom_note_dialog.ts";
import { DomPage } from "./dom_page.ts";
import { DomSearchPage } from "./dom_search_page.tsx";
import type { Backgrounds } from "../ports/backgrounds.ts";
import type { DrawnPage } from "../ports/drawn_page.ts";
import type { NoteDialog } from "../ports/note_dialog.ts";
import type { Page } from "../ports/page.ts";
import type { SearchPage } from "../ports/search_page.ts";

export class DomDrawnPage implements DrawnPage {
  /** Whether an element is in what the `main` keeps of the page left, which is not this page's. */
  private readonly left = (element: Element): boolean => this.canvas.isLeaving(element);

  constructor(
    private readonly document: Document,
    private readonly canvas: DomCanvas,
  ) {}

  blocks(): Page {
    return new DomPage(this.document, this.canvas.main, this.left);
  }

  backgrounds(): Backgrounds | null {
    return DomBackgrounds.of(this.document, this.left);
  }

  noteDialog(): NoteDialog | null {
    return DomNoteDialog.of(this.document, this.left);
  }

  searchPage(searched: string): SearchPage | null {
    return DomSearchPage.find(this.document, searched, this.left);
  }
}
