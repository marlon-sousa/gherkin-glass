// The service of src/services/navigation.ts, with fakes of the shell, its address and the timer.

import assert from "node:assert/strict";
import { test } from "node:test";

import type { PageName } from "../../src/policies/address.ts";
import type { PageFrame } from "../../src/policies/page_frame.ts";
import { FRAME_MILLISECONDS, SETTLE_MILLISECONDS, startNavigation } from "../../src/services/navigation.ts";
import { FakeAddress, FakeCanvas, FakeTimer, settled } from "../support/shell_fakes.ts";

interface Started {
  readonly canvas: FakeCanvas;
  readonly address: FakeAddress;
  readonly timer: FakeTimer;
  readonly drawn: PageName[];
  readonly revealed: string[];
  failures: number;
}

/** A shell opened at `hash`, whose pages have the elements `ids` and draw with the frame titled by their kind, or fail when `failing` says so. */
async function open(hash: string, ids: readonly string[] = [], failing: (page: PageName) => boolean = () => false): Promise<Started> {
  const started: Started = { canvas: new FakeCanvas(), address: new FakeAddress(hash), timer: new FakeTimer(), drawn: [], revealed: [], failures: 0 };
  ids.forEach((id) => started.canvas.ids.add(id));
  await startNavigation({
    canvas: started.canvas,
    address: started.address,
    timer: started.timer,
    draw: async (page) => {
      if (failing(page)) {
        throw new Error("cannot be fetched");
      }
      return (): PageFrame => {
        started.drawn.push(page);
        started.canvas.done.push(`draw ${page.kind}`);
        return { title: `Title of ${page.kind}`, lang: "en", crumbs: [] };
      };
    },
    behave: () => (id) => void started.revealed.push(id),
    afterFocus: (page) => void started.canvas.done.push(`tree ${page.kind}`),
    failure: "This page could not be loaded.",
    onFailure: () => {
      started.failures += 1;
    },
  });
  return started;
}

// Rule 240: opened at its address, the page is drawn, its title set, nothing said, and the focus moved to its h1, or to the element its anchor names.
test("a shell opened at an address draws its page, sets its title, says nothing, and moves the focus to its h1 or its anchor", async () => {
  const atPage = await open("#billing/refunds");
  assert.deepEqual(atPage.canvas.done, ["busy true", "draw feature", "language en", "busy false", "focus h1", "title Title of feature", "frame of Title of feature", "tree feature"]);
  assert.deepEqual(atPage.timer.waits, []);

  const atAnchor = await open("#billing/refunds#store-credit", ["store-credit"]);
  assert.deepEqual(atAnchor.revealed, ["store-credit"]);
  assert.equal(atAnchor.canvas.done.at(-4), "focus store-credit");
  assert.deepEqual(atAnchor.timer.waits, []);
});

// Rule 240: reached from another page, the focus is left where it was while the page is drawn; 150 milliseconds after, the focus is moved and the title set and said, and a frame later the breadcrumb and the tree are drawn again.
test("a page reached from another is drawn, then, after the wait, focused at its h1, titled and said, before its breadcrumb and tree", async () => {
  const shell = await open("");
  shell.canvas.done.length = 0;
  shell.address.go("#billing/");
  await settled();
  assert.deepEqual(shell.canvas.done, ["busy true", "draw folder", "language en", "busy false"]);
  assert.deepEqual(shell.timer.waits, [SETTLE_MILLISECONDS]);
  shell.timer.pass();
  assert.deepEqual(shell.canvas.done.slice(4), ["focus h1", "title Title of folder", "announce Title of folder"]);
  assert.deepEqual(shell.timer.waits, [SETTLE_MILLISECONDS, FRAME_MILLISECONDS]);
  shell.timer.pass();
  assert.deepEqual(shell.canvas.done.slice(7), ["frame of Title of folder", "tree folder"]);
});

// Rules 239 and 240: an anchor the page has gets the focus; one it lacks leaves it at the h1.
test("a page reached at an anchor focuses the anchor's element, expanded, or its h1 when it has none", async () => {
  const shell = await open("", ["store-credit"]);
  shell.address.go("#billing/refunds#store-credit");
  await settled();
  shell.timer.pass();
  assert.deepEqual(shell.revealed, ["store-credit"]);
  assert.equal(shell.canvas.done.at(-3), "focus store-credit");

  shell.address.go("#billing/archive/old#nowhere");
  await settled();
  shell.timer.pass();
  assert.equal(shell.canvas.done.at(-3), "focus h1");
});

// Rule 240: a link to another anchor of the page shown draws nothing again, and moves the focus at once.
test("another anchor of the page shown is focused at once, with nothing drawn again", async () => {
  const shell = await open("#billing/refunds", ["background"]);
  shell.address.go("#billing/refunds#background");
  await settled();
  assert.equal(shell.drawn.length, 1);
  assert.equal(shell.canvas.done.at(-1), "focus background");
  assert.deepEqual(shell.timer.waits, []);
});

// Rule 236: `##` names an element of the page shown, draws nothing, and leaves the address as it was.
test("an element of the page shown is focused, the address left naming the page", async () => {
  const shell = await open("#billing/refunds", ["ghg_main"]);
  shell.address.go("##ghg_main");
  await settled();
  assert.equal(shell.drawn.length, 1);
  assert.equal(shell.canvas.done.at(-1), "focus ghg_main");
  assert.deepEqual(shell.address.replaced, ["#billing/refunds"]);
});

// Rule 236: opened at `##`, the home page is drawn first.
test("a shell opened at an element's address draws the home page first", async () => {
  const shell = await open("##ghg_main");
  assert.deepEqual(shell.drawn, [{ kind: "home" }]);
});

// Rules 236 and 243: after a page that failed, `##` focuses an element of the paragraph's page, drawing nothing.
test("an element's address after a page that failed focuses it, drawing nothing", async () => {
  const shell = await open("#billing/refunds", ["ghg_main"], (page) => page.kind === "feature");
  shell.address.go("##ghg_main");
  await settled();
  assert.deepEqual(shell.drawn, []);
  assert.equal(shell.canvas.done.at(-1), "focus ghg_main");
});

// Rule 243: a page whose data cannot be fetched says so, and disables what needs the data.
test("a page whose data cannot be fetched draws the paragraph that says so", async () => {
  const shell = await open("#billing/refunds", [], (page) => page.kind === "feature");
  assert.deepEqual(shell.canvas.done, ["busy true", "failure This page could not be loaded.", "busy false"]);
  assert.equal(shell.failures, 1);
});

// Rule 240: a reader in the main, which drawing replaces, waits on a silent element outside it, removed once the focus has left it.
test("a page reached from the main holds the focus outside it, released after the focus has moved on", async () => {
  const shell = await open("");
  shell.canvas.done.length = 0;
  shell.canvas.focusInMain = true;
  shell.address.go("#billing/");
  await settled();
  assert.deepEqual(shell.canvas.done, ["hold focus", "busy true", "draw folder", "language en", "busy false"]);
  shell.timer.pass();
  shell.timer.pass();
  assert.deepEqual(shell.canvas.done.slice(5), ["focus h1", "title Title of folder", "announce Title of folder", "frame of Title of folder", "tree folder"]);
  assert.deepEqual(shell.timer.waits, [SETTLE_MILLISECONDS, FRAME_MILLISECONDS, SETTLE_MILLISECONDS]);
  shell.timer.pass();
  assert.equal(shell.canvas.done.at(-1), "release focus");
});

// Rules 240 and 243: reached from another page, one that cannot be loaded leaves the focus in the main, which then holds only the paragraph.
test("a page reached from another that cannot be loaded moves the focus to the main", async () => {
  const shell = await open("", [], (page) => page.kind === "feature");
  shell.canvas.done.length = 0;
  shell.address.go("#billing/refunds");
  await settled();
  assert.deepEqual(shell.canvas.done, ["busy true", "failure This page could not be loaded.", "busy false", "focus main"]);
});

// Rules 240 and 243: a reader in the main who reaches a page that cannot be loaded leaves the silent element for the main.
test("a page reached from the main that cannot be loaded moves the focus to the main and removes the silent element", async () => {
  const shell = await open("", [], (page) => page.kind === "feature");
  shell.canvas.done.length = 0;
  shell.canvas.focusInMain = true;
  shell.address.go("#billing/refunds");
  await settled();
  assert.deepEqual(shell.canvas.done, ["hold focus", "busy true", "failure This page could not be loaded.", "busy false", "focus main", "release focus"]);
});

// Rule 240: an anchor of the page just drawn, followed before the focus has moved to it, first finishes what the page waited for, the silent element released only after the wait.
test("an anchor of the page shown, followed while it waits, finishes the page, then focuses the anchor", async () => {
  const shell = await open("", ["background"]);
  shell.canvas.focusInMain = true;
  shell.address.go("#billing/refunds");
  await settled();
  shell.canvas.done.length = 0;
  shell.address.go("#billing/refunds#background");
  await settled();
  assert.deepEqual(shell.canvas.done, [
    "focus h1",
    "title Title of feature",
    "announce Title of feature",
    "frame of Title of feature",
    "tree feature",
    "focus background",
  ]);
  assert.equal(shell.timer.waits.at(-1), SETTLE_MILLISECONDS);
  shell.timer.pass();
  assert.equal(shell.canvas.done.at(-1), "release focus");
});

// Rule 240: of two pages asked for in turn, only the last is drawn, even when the first one's data comes last.
test("a page left before its data came is not drawn", async () => {
  let release: () => void = () => {};
  const canvas = new FakeCanvas();
  const address = new FakeAddress("");
  const drawn: string[] = [];
  await startNavigation({
    canvas,
    address,
    timer: new FakeTimer(),
    draw: async (page) => {
      if (page.kind === "folder") {
        await new Promise<void>((done) => {
          release = done;
        });
      }
      return () => {
        drawn.push(page.kind);
        return { title: page.kind, lang: "en", crumbs: [] };
      };
    },
    behave: () => () => {},
    afterFocus: () => {},
    failure: "",
    onFailure: () => {},
  });
  address.go("#billing/");
  address.go("#tags/");
  await settled();
  release();
  await settled();
  assert.deepEqual(drawn, ["home", "tags"]);
});
