// Adapter: the canvas port over a shell's markup, its `main`, its breadcrumb and its live region, with the front page its `main` may arrive holding.

import { drawn } from "./jsx/drawing.ts";
import type { Child } from "./jsx/jsx_runtime.ts";
import { MessageParts } from "./jsx/message_parts.tsx";
import type { PageFrame } from "../policies/page_frame.ts";
import type { Canvas } from "../ports/canvas.ts";

export class DomCanvas implements Canvas {
  private readonly breadcrumb: HTMLElement | null;
  private readonly liveRegion: HTMLElement | null;
  /** What the `main` arrived holding, and the title the shell arrived with, when it holds the front page. */
  private readonly frontPage: { readonly nodes: readonly Node[]; readonly title: string } | null;
  /** The shell's search box, and the place in the shell it is put back in when the `main` holding it is drawn again. */
  private readonly searchBox: { readonly form: HTMLElement; readonly parent: Node; readonly before: Node | null } | null;
  /** The link the reader last followed, until a page drawn for it asks where the reader was. */
  private followed: Element | null = null;
  /** Whether the next page drawn keeps what the `main` held until the focus is released. */
  private holding = false;
  /** What the `main` held before the page drawn last, kept unseen while the focus may still be in it. */
  private leaving: Element[] = [];
  /** The search box, when the page drawn last does not hold it and the focus was in it, kept unseen in the `main` until it goes back to the shell. */
  private returning: HTMLElement | null = null;

  private constructor(
    private readonly document: Document,
    readonly main: HTMLElement,
  ) {
    this.breadcrumb = this.document.querySelector<HTMLElement>("nav.ghg-breadcrumb");
    this.liveRegion = this.document.getElementById("ghg_announcement");
    // Copies, so that what a visit adds to the front page, such as its buttons' listeners, is not there the next time.
    this.frontPage = main.childElementCount === 0 ? null : { nodes: [...main.childNodes].map((node) => node.cloneNode(true)), title: this.document.title };
    const form = this.document.querySelector<HTMLElement>("form.ghg-search");
    this.searchBox = form?.parentNode ? { form, parent: form.parentNode, before: form.nextSibling } : null;
    // NVDA 2026.3.1 in browse mode, in Chrome 158, follows a link without moving the focus to it.
    this.document.addEventListener(
      "click",
      (event) => {
        const view = this.document.defaultView;
        this.followed = view !== null && event.target instanceof view.Element ? event.target.closest("a[href]") : null;
      },
      true,
    );
  }

  /** Null for a document that is not a shell, with no `main` to draw in. */
  static of(document: Document): DomCanvas | null {
    const main = document.getElementById("ghg_main");
    return main === null ? null : new DomCanvas(document, main);
  }

  setBusy(busy: boolean): void {
    if (busy) {
      this.main.setAttribute("aria-busy", "true");
    } else {
      this.main.removeAttribute("aria-busy");
    }
  }

  focusMain(): void {
    this.main.focus({ preventScroll: true });
  }

  readerInMain(): boolean {
    const followed = this.followed;
    this.followed = null;
    return this.main.contains(this.document.activeElement) || this.main.contains(followed);
  }

  holdFocus(): void {
    // A page drawn while the focus is still in what the page before kept keeps that too.
    const focused = this.document.activeElement;
    if (focused === null || !this.isLeaving(focused)) {
      this.releaseFocus();
    }
    this.holding = true;
  }

  releaseFocus(): void {
    this.holding = false;
    for (const element of this.leaving) {
      element.remove();
    }
    this.leaving = [];
    if (this.returning !== null && this.searchBox !== null) {
      this.returning.classList.remove("ghg-leaving");
      this.searchBox.parent.insertBefore(this.returning, this.searchBox.before);
    }
    this.returning = null;
  }

  setLanguage(lang: string): void {
    if (this.document.documentElement.lang !== lang) {
      this.document.documentElement.lang = lang;
    }
  }

  setFrame(frame: PageFrame): void {
    const last = frame.crumbs.length - 1;
    this.breadcrumb?.replaceChildren(
      ...drawn(
        this.document,
        <ol>
          {frame.crumbs.map((crumb, place) => (
            <li>
              <a href={crumb.address} aria-current={place === last && "page"}>
                <MessageParts parts={crumb.words} lang={crumb.lang} />
              </a>
            </li>
          ))}
        </ol>,
      ),
    );
  }

  setTitle(title: string): void {
    this.document.title = title;
  }

  announce(words: string): void {
    if (this.liveRegion === null) {
      return;
    }
    // A live region says only what changes in it, so the same words are said again after it is emptied.
    this.liveRegion.textContent = "";
    this.liveRegion.textContent = words;
  }

  focusHeading(): void {
    const heading = [...this.main.querySelectorAll<HTMLElement>("h1")].find((element) => !this.isLeaving(element));
    if (heading !== undefined) {
      takeFocus(heading);
      // NVDA 2026.3.1 in Chrome 158 may move its own cursor to the top of the page when the window scrolls.
      if (this.document.defaultView !== null && this.document.defaultView.scrollY !== 0) {
        this.document.defaultView.scrollTo(0, 0);
      }
    }
  }

  focusElement(id: string): boolean {
    const element = this.document.getElementById(id);
    if (element === null || this.isLeaving(element)) {
      return false;
    }
    focusAndShow(element);
    return true;
  }

  holdsFrontPage(): boolean {
    return this.frontPage !== null;
  }

  restoreFrontPage(): string | null {
    if (this.frontPage === null) {
      return null;
    }
    this.draw(this.frontPage.nodes.map((node) => node.cloneNode(true)));
    return this.frontPage.title;
  }

  drawFailure(words: string): void {
    this.draw(<p>{words}</p>);
  }

  /** The shell's search box, to draw in the `main` of the page of search results. */
  searchForm(): HTMLElement | null {
    return this.searchBox?.form ?? null;
  }

  /** Whether `node` is in what the `main` held before the page drawn last, which `holdFocus` kept, the search box waiting to go back to the shell included. */
  isLeaving(node: Node): boolean {
    return this.leaving.some((element) => element.contains(node)) || (this.returning?.contains(node) ?? false);
  }

  /** Puts what `page` draws in the `main` in place of what it held, the search box back in its place in the shell unless `page` holds it. After `holdFocus`, the page drawn goes first in the `main` and what it held stays after it, unseen, until `releaseFocus`; the search box, when the focus is in it, is not moved meanwhile. */
  draw(page: Child): void {
    const nodes = drawn(this.document, page);
    const search = this.searchBox;
    const box = search?.form ?? null;
    const holding = this.holding;
    this.holding = false;
    const held = box !== null && nodes.includes(box);
    // The search box with the focus is not moved while the focus may still be in it.
    const stays = holding && box !== null && this.main.contains(box) && box.contains(this.document.activeElement);
    if (search !== null && box !== null && (held || !stays)) {
      box.classList.remove("ghg-leaving");
      this.returning = null;
      if (!held && this.main.contains(box)) {
        search.parent.insertBefore(box, search.before);
      }
    }
    if (!holding) {
      this.main.replaceChildren(...nodes);
      return;
    }
    this.leaving = [...this.main.children].filter((element) => element !== box);
    this.mark(this.leaving);
    if (box !== null && held && stays) {
      // The page drawn around the search box, which stays where it is, then what the `main` held after it.
      const at = nodes.indexOf(box);
      box.before(...nodes.slice(0, at));
      box.after(...nodes.slice(at + 1));
      this.main.append(...this.leaving);
      return;
    }
    if (box !== null && stays) {
      this.returning = box;
      this.mark([box]);
    }
    this.main.prepend(...nodes);
  }

  private mark(elements: readonly Element[]): void {
    for (const element of elements) {
      element.classList.add("ghg-leaving");
    }
  }
}

/** An element that is not a link, a button or a field takes the focus from a script only with `tabindex`. */
function takeFocus(element: HTMLElement): void {
  if (!element.hasAttribute("tabindex") && !element.matches("a[href], button, input, select, textarea, summary")) {
    element.setAttribute("tabindex", "-1");
  }
  element.focus({ preventScroll: true });
}

function focusAndShow(element: HTMLElement): void {
  takeFocus(element);
  element.scrollIntoView({ block: "start" });
}
