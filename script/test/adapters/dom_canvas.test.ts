// The adapter of src/adapters/dom_canvas.tsx, on a shell in a document.

import assert from "node:assert/strict";
import { test } from "node:test";

import { Window } from "happy-dom";

import { DomCanvas } from "../../src/adapters/dom_canvas.tsx";

const SHELL = `<!doctype html><html lang="en"><head><title>Site</title></head><body>
<a class="ghg-skip" href="##ghg_main">Skip to content</a>
<nav class="ghg-breadcrumb" aria-label="Breadcrumb"></nav>
<main id="ghg_main" tabindex="-1" aria-busy="true"></main>
<p id="ghg_announcement" class="ghg-announcement" role="status"></p>
</body></html>`;

function shell(markup = SHELL): { readonly window: Window; readonly canvas: DomCanvas } {
  const window = new Window({ url: "https://example.com/site/v1/index.html#billing/" });
  window.document.write(markup);
  return { window, canvas: DomCanvas.of(window.document as unknown as Document)! };
}

// Rule 240: the main is busy while drawn, and the title is said in the live region.
test("the main is marked busy while drawn, and words are said in the live region", () => {
  const { window, canvas } = shell();
  canvas.setBusy(false);
  assert.equal(window.document.querySelector("main")!.getAttribute("aria-busy"), null);
  canvas.setBusy(true);
  assert.equal(window.document.querySelector("main")!.getAttribute("aria-busy"), "true");
  canvas.announce("Tags, Site");
  assert.equal(window.document.querySelector("#ghg_announcement")!.textContent, "Tags, Site");
});

// Rule 240: the reader is in the main by the focus or by the link followed, asked once for each page drawn.
test("the reader is in the main when the focus is there, or when the link they followed is", () => {
  const { window, canvas } = shell();
  const main = window.document.querySelector("main")!;
  main.innerHTML = '<h1 tabindex="-1">Old page</h1><a href="#billing/">billing</a>';
  const skip = window.document.querySelector("a.ghg-skip") as unknown as HTMLElement;
  skip.focus();
  assert.equal(canvas.readerInMain(), false);
  // The focus in the main, as on the h1 the last page drawn gave it.
  (main.querySelector("h1") as unknown as HTMLElement).focus();
  assert.equal(canvas.readerInMain(), true);
  // A link of the main followed in browse mode, while the focus is outside it, counts once.
  skip.focus();
  main.querySelector("a")!.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  assert.equal(canvas.readerInMain(), true);
  assert.equal(canvas.readerInMain(), false);
});

// Rule 240: after holdFocus, the page drawn goes first in the main, what it held stays after it, unseen, with the focus, until released, and neither the h1 nor an id is found in it.
test("what the main held stays, with the focus, after the page drawn until released", () => {
  const { window, canvas } = shell();
  const main = window.document.querySelector("main")!;
  main.innerHTML = '<h1 tabindex="-1">Old page</h1><ul id="kept"><li><a href="#billing/refunds">Refunds</a></li></ul>';
  const link = main.querySelector("a") as unknown as HTMLElement;
  link.focus();
  canvas.holdFocus();
  const page = window.document.createElement("h1");
  page.textContent = "New page";
  canvas.draw([page as unknown as Node]);
  assert.deepEqual(
    [...main.children].map((element) => `${element.tagName} ${element.className}`),
    ["H1 ", "H1 ghg-leaving", "UL ghg-leaving"],
  );
  assert.equal(window.document.activeElement, link);
  assert.equal(canvas.isLeaving(link as unknown as Node), true);
  assert.equal(canvas.focusElement("kept"), false);
  canvas.focusHeading();
  assert.equal(window.document.activeElement, page);
  canvas.releaseFocus();
  assert.deepEqual([...main.children].map((element) => element.textContent), ["New page"]);
  // Without holdFocus, the page drawn replaces what the main held.
  canvas.draw([window.document.createElement("p") as unknown as Node]);
  assert.deepEqual([...main.children].map((element) => element.tagName), ["P"]);
});

// Rule 42: the page's language is the document's.
test("the document's language is set to the page's", () => {
  const { window, canvas } = shell();
  canvas.setLanguage("pt");
  assert.equal(window.document.documentElement.lang, "pt");
});

// Rule 85: the breadcrumb ends with the page's own crumb.
test("the frame draws the breadcrumb, its last crumb the current page", () => {
  const { window, canvas } = shell();
  canvas.setFrame({ title: "", lang: "pt", crumbs: [{ address: "#", words: [{ text: "Site", isolated: false }], lang: null }, { address: "#saque", words: [{ text: "Saque", isolated: true }], lang: "pt" }] });
  assert.equal(
    window.document.querySelector("nav.ghg-breadcrumb")!.innerHTML,
    '<ol><li><a href="#">Site</a></li><li><a href="#saque" aria-current="page"><bdi lang="pt">Saque</bdi></a></li></ol>',
  );
});

// Rule 240: the focus moves to the h1, with the window at the top of the page, scrolled only when it is not there already, or to an element, which takes it without being a stop of the Tab key.
test("the focus moves to the h1, or to the element an id names, which then holds tabindex -1", () => {
  const { window, canvas } = shell();
  window.document.querySelector("main")!.innerHTML = '<h1>Title</h1><h2 id="store-credit">Store credit</h2>';
  const scrolledTo: [number, number][] = [];
  window.scrollTo = ((x: number, y: number) => scrolledTo.push([x, y])) as typeof window.scrollTo;
  canvas.focusHeading();
  assert.equal(window.document.activeElement!.tagName, "H1");
  assert.deepEqual(scrolledTo, []);
  Object.defineProperty(window, "scrollY", { value: 300, configurable: true });
  canvas.focusHeading();
  assert.deepEqual(scrolledTo, [[0, 0]]);
  assert.equal(canvas.focusElement("store-credit"), true);
  assert.equal(window.document.activeElement!.id, "store-credit");
  assert.equal(window.document.activeElement!.getAttribute("tabindex"), "-1");
  assert.equal(canvas.focusElement("nowhere"), false);
});

const FRONT_PAGE_SHELL = SHELL.replace('<main id="ghg_main" tabindex="-1" aria-busy="true"></main>', '<form class="ghg-search"></form><main id="ghg_main" tabindex="-1" aria-busy="true"><h1>Banking</h1><button>Open</button></main>');

// Rule 241: the front page is put back as it arrived, whatever a visit added to it.
test("the front page is put back as it arrived, each time a fresh copy", () => {
  const { window, canvas } = shell(FRONT_PAGE_SHELL);
  const main = window.document.querySelector("main")!;
  main.querySelector("button")!.setAttribute("aria-expanded", "true");
  canvas.draw([]);
  assert.equal(canvas.restoreFrontPage(), "Site");
  assert.equal(main.innerHTML, "<h1>Banking</h1><button>Open</button>");
  const first = main.querySelector("button");
  canvas.restoreFrontPage();
  assert.notEqual(main.querySelector("button"), first);
});

// Rules 216 and 217: the search box drawn in the page of search results goes back to the shell with any other page.
test("the search box goes back to its place in the shell when another page or the front page is drawn", () => {
  const { window, canvas } = shell(FRONT_PAGE_SHELL);
  const form = canvas.searchForm()!;
  const main = window.document.querySelector("main")!;
  canvas.draw([form]);
  assert.equal(form.parentElement, main);
  canvas.restoreFrontPage();
  assert.equal(form.nextElementSibling, main);
  canvas.draw([form]);
  canvas.drawFailure("This page could not be loaded.");
  assert.equal(form.nextElementSibling, main);
});

const SEARCH_SHELL = SHELL.replace('<main id="ghg_main" tabindex="-1" aria-busy="true"></main>', '<form class="ghg-search"><input class="ghg-search-field"></form><main id="ghg_main" tabindex="-1" aria-busy="true"></main>');

/** An element of `window`'s document named by `tag`, holding `text`, as a node to draw. */
function element(window: Window, tag: string, text = ""): Node {
  const made = window.document.createElement(tag);
  made.textContent = text;
  return made as unknown as Node;
}

// Rule 240: searching again from the page of search results, the search box with the focus is not moved, the page drawn around it and first in the main.
test("the search box with the focus stays where it is when the page drawn holds it", () => {
  const { window, canvas } = shell(SEARCH_SHELL);
  const form = canvas.searchForm()!;
  const main = window.document.querySelector("main")!;
  canvas.draw([element(window, "h1", "Results for a"), form, element(window, "ol", "a")]);
  const field = form.querySelector("input") as unknown as HTMLElement;
  field.focus();
  canvas.holdFocus();
  canvas.draw([element(window, "h1", "Results for b"), form, element(window, "ol", "b")]);
  assert.equal(window.document.activeElement, field);
  assert.deepEqual(
    [...main.children].map((child) => `${child.textContent} ${child.className}`),
    ["Results for b ", " ghg-search", "b ", "Results for a ghg-leaving", "a ghg-leaving"],
  );
  canvas.releaseFocus();
  assert.deepEqual([...main.children].map((child) => child.className), ["", "ghg-search", ""]);
});

// Rule 240: a page drawn without the search box, while the focus is in it, leaves it in the main, unseen, until released, when it goes back to the shell.
test("the search box with the focus goes back to the shell only once released", () => {
  const { window, canvas } = shell(SEARCH_SHELL);
  const form = canvas.searchForm()!;
  const main = window.document.querySelector("main")!;
  canvas.draw([element(window, "h1", "Results for a"), form]);
  const field = form.querySelector("input") as unknown as HTMLElement;
  field.focus();
  canvas.holdFocus();
  canvas.draw([element(window, "h1", "Refunds")]);
  assert.equal(window.document.activeElement, field);
  assert.equal(form.parentElement, main);
  assert.equal(form.classList.contains("ghg-leaving"), true);
  assert.equal(canvas.isLeaving(field as unknown as Node), true);
  canvas.releaseFocus();
  assert.equal(form.nextElementSibling, main);
  assert.equal(form.classList.contains("ghg-leaving"), false);
  assert.deepEqual([...main.children].map((child) => child.textContent), ["Refunds"]);
});

// Rule 240: a page drawn while the focus is still in what the page before kept keeps that too, until released.
test("what a page kept stays while the focus is in it, when another page is drawn", () => {
  const { window, canvas } = shell();
  const main = window.document.querySelector("main")!;
  main.innerHTML = '<ul><li><a href="#billing/">billing</a></li></ul>';
  const link = main.querySelector("a") as unknown as HTMLElement;
  link.focus();
  canvas.holdFocus();
  canvas.draw([element(window, "h1", "billing")]);
  canvas.holdFocus();
  canvas.draw([element(window, "h1", "Banking")]);
  assert.equal(window.document.activeElement, link);
  assert.deepEqual([...main.children].map((child) => child.textContent), ["Banking", "billing", "billing"]);
  canvas.releaseFocus();
  assert.deepEqual([...main.children].map((child) => child.textContent), ["Banking"]);
});

// Rule 240: from a page of search results to another, the focus elsewhere in the main, the search box goes to the page drawn, seen, and is never removed with what the main held.
test("the search box goes to the page drawn that holds it, whatever has the focus", () => {
  const { window, canvas } = shell(SEARCH_SHELL);
  const form = canvas.searchForm()!;
  const main = window.document.querySelector("main")!;
  canvas.draw([element(window, "h1", "Results for a"), form, element(window, "ol", "a")]);
  const heading = main.querySelector("h1") as unknown as HTMLElement;
  heading.tabIndex = -1;
  heading.focus();
  canvas.holdFocus();
  canvas.draw([element(window, "h1", "Results for b"), form, element(window, "ol", "b")]);
  assert.equal(window.document.activeElement, heading);
  assert.deepEqual(
    [...main.children].map((child) => `${child.textContent} ${child.className}`),
    ["Results for b ", " ghg-search", "b ", "Results for a ghg-leaving", "a ghg-leaving"],
  );
  canvas.releaseFocus();
  assert.equal(form.parentElement, main);
  assert.equal(form.classList.contains("ghg-leaving"), false);
});
