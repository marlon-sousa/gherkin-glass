// Service: the page an address names, drawn in the shell, the focus left where it was while a page reached from another is drawn, then moved to the page, with the title said, before the breadcrumb and the tree are drawn again; and moved to the page of a shell just opened, saying nothing.

import { type PageName, type Target, readTarget, targetAddress } from "../policies/address.ts";
import type { PageFrame } from "../policies/page_frame.ts";
import type { Address, Canvas } from "../ports/canvas.ts";
import type { Timer } from "../ports/timer.ts";

/** The wait between a page reached from another being drawn and the focus moving: a screen reader can lose its place when the focus moves as soon as the page is drawn. */
export const SETTLE_MILLISECONDS = 150;

/** About one frame of the screen: long enough for NVDA 2026.3.1 in Chrome 158 to move its own cursor where the focus went. */
export const FRAME_MILLISECONDS = 20;

/** Fetches what the page `page` names needs, and resolves with what draws it in the canvas's `main` and returns its frame; rejects when the site's data it needs cannot be fetched or read. */
export type PageDrawing = (page: PageName) => Promise<() => PageFrame>;

/** Starts the behaviour of the page just drawn, such as its blocks' buttons, and returns what expands every block an element is inside. */
export type PageBehaviour = (page: PageName) => (id: string) => void;

export interface NavigationParts {
  readonly canvas: Canvas;
  readonly address: Address;
  readonly timer: Timer;
  readonly draw: PageDrawing;
  readonly behave: PageBehaviour;
  /** Marks the page drawn in what the shell shows beside it, the folder tree, once the focus has moved: the reader may have followed one of its links. */
  readonly afterFocus: (page: PageName) => void;
  /** The words of the paragraph drawn when a page cannot be loaded. */
  readonly failure: string;
  /** Called when a page cannot be loaded, to disable what cannot act without the site's data. */
  readonly onFailure: () => void;
}

export async function startNavigation(parts: NavigationParts): Promise<void> {
  const { canvas, address, timer } = parts;
  let shown: string | null = null;
  let reveal: (id: string) => void = () => {};
  let drawing = 0;
  let hash = address.hash();
  /** What waits on the timer for the page drawn last, until its breadcrumb and tree are drawn. */
  let pending: (() => void) | null = null;

  const later = (milliseconds: number, handler: () => void): void => {
    pending = handler;
    timer.after(milliseconds, () => {
      pending = null;
      handler();
    });
  };

  /** Runs at once what waits for the page drawn last, up to drawing its breadcrumb and tree, leaving the release of the focus on its timer. */
  const finish = (): void => {
    while (pending !== null) {
      const handler = pending;
      pending = null;
      timer.cancel();
      handler();
    }
  };

  /** Moves the focus to `id`, or to the page's `h1` when the page has no such element and the reader came from another page. */
  const focus = (id: string | null, toHeading: boolean): void => {
    if (id !== null) {
      reveal(id);
      if (canvas.focusElement(id)) {
        return;
      }
    }
    if (toHeading) {
      canvas.focusHeading();
    }
  };

  const draw = async (page: PageName, anchor: string | null, reached: boolean): Promise<void> => {
    drawing += 1;
    const mine = drawing;
    pending = null;
    timer.cancel();
    if (reached && canvas.readerInMain()) {
      canvas.holdFocus();
    }
    canvas.setBusy(true);
    let drawn: () => PageFrame;
    try {
      drawn = await parts.draw(page);
    } catch {
      if (mine === drawing) {
        shown = null;
        canvas.drawFailure(parts.failure);
        canvas.setBusy(false);
        if (reached) {
          canvas.focusMain();
        }
        canvas.releaseFocus();
        parts.onFailure();
      }
      return;
    }
    if (mine !== drawing) {
      return;
    }
    const frame = drawn();
    shown = targetAddress(page);
    canvas.setLanguage(frame.lang);
    reveal = parts.behave(page);
    canvas.setBusy(false);
    // NVDA 2026.3.1 in Chrome 158 announces the document when the element with the focus disappears, and the breadcrumb and the tree may hold the link followed.
    const surround = (): void => {
      canvas.setFrame(frame);
      parts.afterFocus(page);
      // NVDA 2026.3.1 in Chrome 158 goes back to the top of the page when the element its cursor is on disappears, a moment after the focus has left it.
      if (reached) {
        timer.after(SETTLE_MILLISECONDS, () => canvas.releaseFocus());
      }
    };
    const settle = (): void => {
      focus(anchor, true);
      canvas.setTitle(frame.title);
      if (reached) {
        canvas.announce(frame.title);
      }
      if (reached) {
        later(FRAME_MILLISECONDS, surround);
      } else {
        surround();
      }
    };
    // A shell just opened says nothing, since a screen reader reads the page as it opens, and starts the reader at its content.
    if (!reached) {
      settle();
    } else {
      later(SETTLE_MILLISECONDS, settle);
    }
  };

  const show = async (target: Target, reached: boolean): Promise<void> => {
    if (target.kind === "element") {
      // Only a shell opened at an element's address has drawn nothing yet; one whose page failed keeps the paragraph that says so.
      if (drawing === 0) {
        await draw({ kind: "home" }, null, false);
      }
      focus(target.id, false);
      return;
    }
    if (shown === targetAddress(target.page)) {
      finish();
      focus(target.anchor, true);
      return;
    }
    await draw(target.page, target.anchor, reached);
  };

  address.onChange((changed) => {
    const target = readTarget(changed);
    if (target.kind === "element") {
      // An element of the page shown leaves the address naming the page, so that a reload draws it again.
      address.replace(hash);
    } else {
      hash = changed;
    }
    void show(target, true);
  });
  await show(readTarget(hash), false);
}
