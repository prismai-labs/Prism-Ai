import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../js/landing.js", import.meta.url), "utf8");
const documentHandlers = new Map();
const toggleHandlers = new Map();
const linkHandlers = new Map();
const attrs = new Map([["aria-expanded", "false"]]);
let open = false;
const menuLink = { addEventListener(name, callback) { linkHandlers.set(name, callback); } };
const menu = {
  classList: { toggle(name, value) { assert.equal(name, "is-open"); open = Boolean(value); } },
  querySelectorAll(selector) { assert.equal(selector, "a"); return [menuLink]; },
  contains(target) { return target === menuLink; }
};
const headerStates = new Map();
const siteHeader = { classList: { toggle(name, value) { headerStates.set(name, Boolean(value)); } } };
const toggle = {
  textContent: "Menu",
  addEventListener(name, callback) { toggleHandlers.set(name, callback); },
  getAttribute(name) { return attrs.get(name); },
  setAttribute(name, value) { attrs.set(name, value); },
  focus() { this.focused = true; },
  contains(target) { return target === toggle; }
};
const document = {
  addEventListener(name, callback) { documentHandlers.set(name, callback); },
  querySelector(selector) {
    if (selector === "[data-menu-toggle]") return toggle;
    if (selector === ".site-header") return siteHeader;
    throw new Error(`Unexpected selector: ${selector}`);
  },
  getElementById(id) { return id === "site-primary-nav" ? menu : null; },
  querySelectorAll() { return []; }
};
const window = { PrismAI: { auth: { getCurrentUser: () => null } } };
vm.runInNewContext(source, { window, document, navigator: {}, console });
documentHandlers.get("DOMContentLoaded")();

// Toggle opens the menu and updates its accessible state.
toggleHandlers.get("click")();
assert.equal(open, true);
assert.equal(attrs.get("aria-expanded"), "true");
assert.equal(toggle.textContent, "Close");
assert.equal(headerStates.get("menu-open"), true);

// Selecting a destination closes it again.
linkHandlers.get("click")?.();
assert.equal(open, false);
assert.equal(headerStates.get("menu-open"), false);

// Escape closes an open menu.
toggleHandlers.get("click")();
documentHandlers.get("keydown")({ key: "Escape" });
assert.equal(open, false);
assert.equal(toggle.focused, true, "Escape should return focus to the menu toggle");

// Clicking outside dismisses the open menu.
toggleHandlers.get("click")();
documentHandlers.get("click")({ target: {} });
assert.equal(open, false);

console.log("Landing navigation tests passed: toggle, ARIA state, Escape, and outside-click dismissal.");
