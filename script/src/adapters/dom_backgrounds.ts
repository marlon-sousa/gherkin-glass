// Adapter: the backgrounds port over the page's checkbox, as dom_feature_page.tsx draws it.

import type { Backgrounds } from "../ports/backgrounds.ts";

export class DomBackgrounds implements Backgrounds {
  private constructor(
    private readonly document: Document,
    private readonly checkbox: HTMLInputElement,
  ) {}

  /** Null on a page without the checkbox, where no scenario starts with a background's steps, but for the elements `left` says the page left. */
  static of(document: Document, left: (element: Element) => boolean = () => false): DomBackgrounds | null {
    const checkbox = [...document.querySelectorAll<HTMLInputElement>("input.ghg-inline-backgrounds")].find((element) => !left(element));
    return checkbox ? new DomBackgrounds(document, checkbox) : null;
  }

  writtenInline(): boolean {
    // `checked` may hold what a browser restored from an earlier visit, not what the page says.
    return this.checkbox.defaultChecked;
  }

  setInline(inline: boolean): void {
    this.checkbox.checked = inline;
  }

  onSwitch(handler: (inline: boolean) => void): void {
    this.checkbox.addEventListener("change", () => handler(this.checkbox.checked));
  }

  onReturn(handler: () => void): void {
    const listening = new AbortController();
    this.document.defaultView?.addEventListener(
      "pageshow",
      (event) => {
        // In a shell, the page this checkbox is on may have been replaced by another since.
        if (!this.checkbox.isConnected) {
          listening.abort();
        } else if (event.persisted) {
          handler();
        }
      },
      { signal: listening.signal },
    );
  }
}
