import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../js/landing.js", import.meta.url), "utf8");

function boot({ reducedMotion = false } = {}) {
  const documentHandlers = new Map();
  const windowHandlers = new Map();
  const rootClasses = new Set();
  const headerClasses = new Set();
  const observed = [];
  const removed = [];
  const targetClasses = [new Set(), new Set()];
  const targetStyles = [new Map(), new Map()];
  const targets = targetClasses.map((classes, index) => ({
    classList: { add(...names) { names.forEach((n) => classes.add(n)); } },
    style: { setProperty(name, value) { targetStyles[index].set(name, value); } }
  }));
  let intersectionCallback;
  let scrollY = 0;
  const siteHeader = { classList: { toggle(name, value) {
    if (value) headerClasses.add(name); else headerClasses.delete(name);
  } } };
  const document = {
    documentElement: { classList: { add(name) { rootClasses.add(name); } } },
    addEventListener(name, callback) { documentHandlers.set(name, callback); },
    querySelector(selector) { return selector === ".site-header" ? siteHeader : null; },
    querySelectorAll(selector) {
      if (selector === ".copy-text-btn") return [];
      if (selector.startsWith(".content-shell")) return targets;
      return [];
    },
    getElementById() { return null; }
  };
  class FakeIntersectionObserver {
    constructor(callback, options) { intersectionCallback = callback; this.options = options; }
    observe(target) { observed.push(target); }
    unobserve(target) { removed.push(target); }
  }
  const window = {
    PrismAI: { auth: { getCurrentUser: () => null } },
    IntersectionObserver: FakeIntersectionObserver,
    matchMedia: () => ({ matches: reducedMotion }),
    addEventListener(name, callback) { windowHandlers.set(name, callback); },
    get scrollY() { return scrollY; },
    set scrollY(value) { scrollY = value; }
  };
  vm.runInNewContext(source, { window, document, navigator: {}, console });
  documentHandlers.get("DOMContentLoaded")();
  return { document, window, rootClasses, headerClasses, observed, removed, targets, targetClasses, targetStyles, intersectionCallback, windowHandlers };
}

const animated = boot();
assert.ok(animated.rootClasses.has("prism-motion-ready"), "motion mode should activate when reduced motion is not requested");
assert.equal(animated.observed.length, 2, "all eligible below-the-fold items should be observed");
assert.ok(animated.targetClasses[0].has("prism-reveal"));
assert.ok(animated.targetClasses[0].has("prism-reveal-d0"));
assert.ok(animated.targetClasses[1].has("prism-reveal-d1"));
animated.intersectionCallback([{ target: animated.targets[0], isIntersecting: true }], { unobserve(target) { animated.removed.push(target); } });
assert.ok(animated.targetClasses[0].has("is-visible"), "visible elements should reveal");
assert.ok(!animated.targetClasses[1].has("is-visible"), "offscreen elements should wait until visible");
assert.deepEqual(animated.removed, [animated.targets[0]], "revealed targets should stop being observed");

animated.window.scrollY = 30;
animated.windowHandlers.get("scroll")();
assert.ok(animated.headerClasses.has("is-scrolled"), "the sticky header should gain its scrolled state");

const reduced = boot({ reducedMotion: true });
assert.ok(!reduced.rootClasses.has("prism-motion-ready"), "reduced motion must not hide content for reveal animations");
assert.equal(reduced.observed.length, 0, "reduced motion must skip IntersectionObserver reveal effects");

console.log("Landing motion tests passed: scroll reveals, observer cleanup, sticky-header state and reduced-motion fallback.");
