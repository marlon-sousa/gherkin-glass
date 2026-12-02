// Adapter: the address port over the window's location and history, catching the links that name an element of the page shown, the address already shown, which change nothing by themselves, or the home page by an empty `#`, which the browser would scroll to the top for.

import { followedLink } from "./followed_link.ts";
import type { Address } from "../ports/canvas.ts";

export class DomAddress implements Address {
  constructor(private readonly window: Window) {}

  hash(): string {
    return this.window.location.hash;
  }

  replace(hash: string): void {
    const address = new URL(this.window.location.href);
    address.hash = hash;
    this.window.history.replaceState(this.window.history.state, "", address.href);
  }

  onChange(handler: (hash: string) => void): void {
    this.window.addEventListener("hashchange", () => handler(this.window.location.hash));
    this.window.document.addEventListener("click", (event) => {
      const hash = followedLink(event)?.getAttribute("href") ?? "";
      if (!hash.startsWith("#")) {
        return;
      }
      // A link to an element of the page shown changes no entry of the history.
      if (hash.startsWith("##")) {
        event.preventDefault();
        handler(hash);
      } else if (hash === "#") {
        // An empty `#` names the top of the page, where Chrome 158 scrolls and NVDA 2026.3.1 moves its cursor, saying what is there.
        event.preventDefault();
        if (this.window.location.hash !== "") {
          const address = new URL(this.window.location.href);
          address.hash = "";
          this.window.history.pushState(null, "", `${address.href}#`);
        }
        handler("");
      } else if (hash === this.window.location.hash) {
        handler(hash);
      }
    });
  }
}
