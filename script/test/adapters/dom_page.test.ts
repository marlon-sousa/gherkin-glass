// The adapters of src/adapters/, on the pages billing/refunds and billing/ of tests/fixtures/pages as the script drew them, with the service behind them.

import assert from "node:assert/strict";
import { test } from "node:test";

import { Window } from "happy-dom";

import { DomBackgrounds } from "../../src/adapters/dom_backgrounds.ts";
import { DomPage } from "../../src/adapters/dom_page.ts";
import { LocalMemory } from "../../src/adapters/local_memory.ts";
import { startCollapsing } from "../../src/services/collapsing.ts";
import type { Memory } from "../../src/ports/memory.ts";
import { drawnPage } from "../support/drawn_pages.ts";

/** What expands the block an anchor names on each page opened, as the navigation does once it has drawn it. */
const reveals = new WeakMap<Window, (anchor: string) => void>();
const reveal = (window: Window, anchor: string): void => reveals.get(window)!(anchor);

/** The page, its script started with `memory`. */
function open(memory: Memory = new Map() as unknown as Memory): Window {
  const window = drawnPage("site/feature/billing/refunds.html", "https://example.com/site/#billing/refunds");
  const kept = new Map<string, string>();
  const store: Memory = memory instanceof Map ? { get: (key) => kept.get(key) ?? null, set: (key, value) => void kept.set(key, value) } : memory;
  const document = window.document as unknown as Document;
  const backgrounds = DomBackgrounds.of(document);
  reveals.set(window, startCollapsing(new DomPage(document), store, "/site/#billing/refunds", backgrounds && { backgrounds, siteRoot: "/site/" }));
  return window;
}

const button = (window: Window, anchor: string) => window.document.querySelector(`#${anchor} > button`)!;
/** The block of `anchor`: its heading's parent, or the item of an examples block itself. */
const block = (window: Window, anchor: string) => {
  const target = window.document.querySelector(`#${anchor}`)!;
  return target.matches("li") ? target : target.parentElement!;
};
const content = (window: Window, anchor: string) => block(window, anchor).querySelector(":scope > .ghg-content")!;
const expanded = (window: Window, anchor: string): boolean => button(window, anchor).getAttribute("aria-expanded") === "true";

test("every block of the page is found, with the blocks it is inside", () => {
  const window = open();
  const page = new DomPage(window.document as unknown as Document);
  const found = page.blocks().map((block) => [block.anchor, block.parent?.anchor ?? null]);
  assert.deepEqual(found, [
    ["background", null],
    ["outside_rules", null],
    ["refund-a-card-payment", "outside_rules"],
    ["refund-a-card-payment_background_1", "refund-a-card-payment"],
    ["refund-count-items", "outside_rules"],
    ["refund-count-items_background_1", "refund-count-items"],
    ["cheap", "refund-count-items"],
    ["cheap_runs", "cheap"],
    ["refund-count-items-row-1", "cheap_runs"],
    ["examples", "refund-count-items"],
    ["refunds-after-thirty-days", null],
    ["an-old-order", "refunds-after-thirty-days"],
    ["store-credit", "refunds-after-thirty-days"],
    ["store-credit_background_1", "store-credit"],
    ["store-credit_background_2", "store-credit"],
    ["refund-again-count-times", "refunds-after-thirty-days"],
    ["refund-again-count-times_background_1", "refund-again-count-times"],
    ["refund-again-count-times_background_2", "refund-again-count-times"],
    ["again", "refund-again-count-times"],
    ["again_runs", "again"],
    ["refund-again-count-times-row-1", "again_runs"],
    ["rule", null],
    ["refund-a-refund", "rule"],
    ["refund-a-refund_background_1", "refund-a-refund"],
  ]);
  // Only a background whose state the checkbox sets says its state while the box is unchecked, and whether it is inside a scenario.
  const following = page.blocks().filter((block) => block.expandedWhenUnchecked !== null);
  assert.deepEqual(
    following.map((block) => [block.anchor, block.expandedWhenUnchecked, block.inScenario]),
    [
      ["background", true, false],
      ["refund-a-card-payment_background_1", false, true],
      ["refund-count-items_background_1", false, true],
      ["an-old-order", true, false],
      ["store-credit_background_1", false, true],
      ["store-credit_background_2", false, true],
      ["refund-again-count-times_background_1", false, true],
      ["refund-again-count-times_background_2", false, true],
      ["refund-a-refund_background_1", false, true],
    ],
  );
});

test("an examples block's runs start collapsed, and revealing a run, or the line that once held them, expands them", () => {
  const window = open();
  assert.equal(expanded(window, "again_runs"), false);
  assert.equal(content(window, "again_runs").hasAttribute("hidden"), true);
  (window.document.querySelector(".ghg-collapse-all") as unknown as HTMLElement).click();
  reveal(window, "refund-again-count-times-row-1");
  for (const anchor of ["refunds-after-thirty-days", "refund-again-count-times", "again", "again_runs", "refund-again-count-times-row-1"]) {
    assert.equal(expanded(window, anchor), true, anchor);
  }
  // An old link to the outline's examples as scenarios lands on the line before its examples, inside the outline.
  (window.document.querySelector(".ghg-collapse-all") as unknown as HTMLElement).click();
  reveal(window, "refund-again-count-times_scenarios");
  assert.equal(window.document.querySelector("#refund-again-count-times_scenarios")!.matches("p.ghg-runs"), true);
  for (const anchor of ["refunds-after-thirty-days", "refund-again-count-times"]) {
    assert.equal(expanded(window, anchor), true, anchor);
  }
  assert.equal(expanded(window, "again"), false);
});

test("an outline's examples start collapsed, and their buttons and revealing one expand them", () => {
  const window = open();
  for (const anchor of ["cheap", "examples", "again"]) {
    assert.equal(expanded(window, anchor), false, anchor);
    assert.equal(content(window, anchor).hasAttribute("hidden"), true, anchor);
  }
  (button(window, "cheap") as unknown as HTMLElement).click();
  assert.equal(expanded(window, "cheap"), true);
  assert.equal(content(window, "cheap").hasAttribute("hidden"), false);
  (window.document.querySelector(".ghg-collapse-all") as unknown as HTMLElement).click();
  assert.equal(expanded(window, "cheap"), false);
  reveal(window, "again");
  for (const anchor of ["refunds-after-thirty-days", "refund-again-count-times", "again"]) {
    assert.equal(expanded(window, anchor), true, anchor);
  }
});

test("an examples item's state is remembered under its anchor, and wins when the page is opened again", () => {
  const kept = new Map<string, string>();
  const memory: Memory = { get: (key) => kept.get(key) ?? null, set: (key, value) => void kept.set(key, value) };
  const window = open(memory);
  (button(window, "cheap") as unknown as HTMLElement).click();
  assert.equal(kept.get("gherkin-glass:/site/#billing/refunds#cheap"), "expanded");
  assert.equal(expanded(open(memory), "cheap"), true);
});

test("the scenarios outside every rule are one block, which collapses and is revealed by a scenario's anchor", () => {
  const window = open();
  assert.equal(button(window, "outside_rules").textContent, "Outside any rule");
  (button(window, "outside_rules") as unknown as HTMLElement).click();
  assert.equal(expanded(window, "outside_rules"), false);
  assert.equal(content(window, "outside_rules").hasAttribute("hidden"), true);
  assert.ok(window.document.querySelector('nav a[href="#billing/refunds#refund-a-card-payment"]'));
  reveal(window, "refund-a-card-payment");
  assert.equal(expanded(window, "outside_rules"), true);
});

test("pressing a button hides its block's content and says so, and pressing it again shows it", () => {
  const window = open();
  (button(window, "refunds-after-thirty-days") as unknown as HTMLElement).click();
  assert.equal(expanded(window, "refunds-after-thirty-days"), false);
  assert.equal(content(window, "refunds-after-thirty-days").hasAttribute("hidden"), true);
  // The blocks inside keep their own state, hidden with the rule's content.
  assert.equal(expanded(window, "store-credit"), true);
  (button(window, "refunds-after-thirty-days") as unknown as HTMLElement).click();
  assert.equal(content(window, "refunds-after-thirty-days").hasAttribute("hidden"), false);
});

test("collapse all and expand all set every block of the page", () => {
  const window = open();
  (window.document.querySelector(".ghg-collapse-all") as unknown as HTMLElement).click();
  assert.equal(window.document.querySelectorAll(".ghg-content:not([hidden])").length, 0);
  (window.document.querySelector(".ghg-expand-all") as unknown as HTMLElement).click();
  assert.equal(window.document.querySelectorAll(".ghg-content[hidden]").length, 0);
});

test("revealing an anchor expands it and the blocks around it, whatever was remembered", () => {
  const kept = new Map<string, string>();
  for (const anchor of ["refunds-after-thirty-days", "refund-again-count-times", "again"]) {
    kept.set(`gherkin-glass:/site/#billing/refunds#${anchor}`, "collapsed");
  }
  const memory: Memory = { get: (key) => kept.get(key) ?? null, set: (key, value) => void kept.set(key, value) };
  const window = open(memory);
  reveal(window, "again");
  for (const anchor of ["refunds-after-thirty-days", "refund-again-count-times", "again"]) {
    assert.equal(expanded(window, anchor), true, anchor);
  }
  assert.equal(kept.get("gherkin-glass:/site/#billing/refunds#again"), "expanded");
});

test("the browser's storage keeps each state, and a storage that refuses keeps nothing without failing", () => {
  const window = new Window({ url: "https://example.com/" });
  const global = globalThis as unknown as { window?: unknown };
  global.window = window;
  try {
    const memory = new LocalMemory();
    memory.set("k", "collapsed");
    assert.equal(memory.get("k"), "collapsed");
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("storage is forbidden");
      },
    });
    memory.set("k", "expanded");
    assert.equal(memory.get("k"), null);
  } finally {
    delete global.window;
  }
});

// A folder page, the page billing/ of tests/fixtures/pages: docs/BEHAVIOUR.md, rule 84.

function openFolder(kept: Map<string, string>): Window {
  const window = drawnPage("site/folder/billing/index.html", "https://example.com/site/#billing/");
  const memory: Memory = { get: (key) => kept.get(key) ?? null, set: (key, value) => void kept.set(key, value) };
  startCollapsing(new DomPage(window.document as unknown as Document), memory, "/site/#billing/", null);
  return window;
}

test("a folder page's feature shows its contents by its button, remembered under its link's address", () => {
  const kept = new Map<string, string>();
  const window = openFolder(kept);
  const page = new DomPage(window.document as unknown as Document);
  assert.deepEqual(
    page.blocks().map((block) => [block.anchor, block.parent]),
    [["#billing/refunds", null]],
  );
  const toggle = window.document.querySelector(".ghg-feature > button") as unknown as HTMLElement;
  const contents = window.document.querySelector(".ghg-feature > .ghg-content")!;
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(contents.hasAttribute("hidden"), true);
  toggle.click();
  assert.equal(toggle.getAttribute("aria-expanded"), "true");
  assert.equal(contents.hasAttribute("hidden"), false);
  assert.equal(kept.get("gherkin-glass:/site/#billing/##billing/refunds"), "expanded");
  const again = openFolder(kept);
  assert.equal(again.document.querySelector(".ghg-feature > button")!.getAttribute("aria-expanded"), "true");
});

// Rule 240: the blocks and features of what the main held before the page drawn, kept until the focus has left it, are not the page's.
test("the blocks and features the page left are not found", () => {
  const window = openFolder(new Map());
  const document = window.document as unknown as Document;
  const main = document.querySelector("main")!;
  assert.equal(new DomPage(document, main, () => false).blocks().length, 1);
  assert.deepEqual(new DomPage(document, main, (element) => main.contains(element)).blocks(), []);
});
