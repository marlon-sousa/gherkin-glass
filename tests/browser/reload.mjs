// docs/BEHAVIOUR.md, "Reloading", rules 71 and 72, checked in Chromium with
// Playwright: ghg serve --watch serves a copy of tests/fixtures/serve/reload,
// a feature changes, and the shell must reload and draw the page again at the
// reader's heading.
//
// Run from the repository's root, after cargo build and npm ci in script/,
// with Playwright's Chromium installed:
//   node tests/browser/reload.mjs
// cargo xtask check-browser does all of it. GHG names another ghg binary than
// target/debug/ghg.

import { spawn } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import assert from "node:assert/strict";
import { chromium, ghg } from "./support.mjs";

const folder = mkdtempSync(join(tmpdir(), "ghg-reload-"));
cpSync("tests/fixtures/serve/reload", folder, { recursive: true });
const feature = join(folder, "features/many-scenarios.feature");

// ghg serve --watch at `port`, and the address it prints.
async function serve(port) {
  const server = spawn(ghg, ["serve", "--watch", "--port", String(port)], { cwd: folder });
  const firstLine = await new Promise((done) =>
    createInterface({ input: server.stdout }).once("line", done),
  );
  const address = /^The site is served at (\S+)\. /.exec(firstLine)?.[1];
  assert.ok(address, firstLine);
  return { server, address };
}

// Stops `server` and waits for it to exit, since Windows 11 keeps its working folder until then.
async function stop(server) {
  if (server.exitCode === null && server.signalCode === null) {
    const exited = new Promise((done) => server.once("exit", done));
    server.kill();
    await exited;
  }
}

let { server, address } = await serve(0);

const browser = await chromium.launch();
let build = 1;

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  const heading = (n) => `scenario-number-${n}`;

  // Waits for the page of version `build`.
  async function reloaded() {
    await page.waitForFunction(
      (number) =>
        document.querySelector('script[src*="/__ghg/reload.js"]')?.src.endsWith(`build=${number}`),
      build,
      { timeout: 15000 },
    );
    await page.waitForLoadState("load");
    await page.waitForFunction(() => !document.getElementById("ghg_main")?.hasAttribute("aria-busy"));
    await page.waitForTimeout(200);
  }

  // Changes a feature, then waits for the page of the next version.
  async function rebuild(change = (text) => `${text}\n`) {
    build += 1;
    writeFileSync(feature, change(readFileSync(feature, "utf8")));
    await reloaded();
  }

  const where = () =>
    page.evaluate(() => ({
      focused: document.activeElement.id || document.activeElement.tagName,
      scrollY: Math.round(scrollY),
    }));
  const topOf = (id) =>
    // `+ 0` turns the -0 of a top a fraction of a pixel above the window into 0.
    page.evaluate((id) => Math.round(document.getElementById(id).getBoundingClientRect().top) + 0, id);
  // The room rule 240 keeps above a heading scrolled to the top, for the ring of the focus.
  const room = (id) => page.evaluate((id) => Math.round(parseFloat(getComputedStyle(document.getElementById(id)).scrollMarginTop)), id);

  await page.goto(`${address}index.html#many-scenarios`);
  await page.waitForFunction(() => !document.getElementById("ghg_main")?.hasAttribute("aria-busy"));

  // Focus in the window wins over the scroll: heading 4's button is focused
  // in the middle of the window, while heading 3's top is above it.
  await page.evaluate((id) => {
    const button = document.querySelector(`#${id} button`);
    button.focus({ preventScroll: true });
    document.getElementById(id).scrollIntoView({ block: "center" });
  }, heading(4));
  assert.ok((await topOf(heading(3))) < 0, "focus case, heading 3 above the window");
  await rebuild();
  assert.equal((await where()).focused, heading(4), "focus case");
  assert.ok((await room(heading(4))) > 0, "focus case, room above the heading");
  assert.equal(await topOf(heading(4)), await room(heading(4)), "focus case, scrolled to the heading");

  // Scrolled on with the mouse, the focused heading out of the window: the scroll counts.
  await page.evaluate((id) => {
    document.getElementById(id).scrollIntoView();
    scrollBy(0, 100);
  }, heading(7));
  await rebuild();
  assert.equal((await where()).focused, heading(7), "scroll case");
  assert.equal(await topOf(heading(7)), await room(heading(7)), "scroll case, scrolled to the heading");

  // At the top, with nothing focused: the page opens as any page does.
  await page.evaluate(() => {
    document.activeElement.blur();
    scrollTo(0, 0);
  });
  await rebuild();
  assert.equal((await where()).scrollY, 0, "top case");

  assert.equal((await where()).focused, "H1", "top case, the page opened at its h1");

  // A heading the page no longer has: the page opens as any page does.
  await page.evaluate((id) => document.getElementById(id).scrollIntoView(), heading(5));
  await rebuild((text) => text.replace("Scenario number 5", "Scenario renamed"));
  assert.equal((await where()).focused, "H1", "renamed case, the page opened at its h1");

  // While ghg serve does not answer, the script keeps asking.
  const port = new URL(address).port;
  await stop(server);
  await page.waitForTimeout(2500);
  ({ server, address } = await serve(port));
  build = 1;
  await reloaded();

  console.log("The reload keeps the reader's heading, in every case.");
} finally {
  await browser.close();
  await stop(server);
  rmSync(folder, { recursive: true, force: true });
}
