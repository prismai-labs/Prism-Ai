import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const demoSource = readFileSync(new URL("../js/landing-demo.js", import.meta.url), "utf8");
const redirectSource = readFileSync(new URL("../js/redirect-demo.js", import.meta.url), "utf8");

assert.equal(demoSource.includes(".style."), false, "landing-demo.js must never mutate inline styles under strict CSP");
assert.equal(redirectSource.includes(".style."), false, "redirect-demo.js must never mutate inline styles under strict CSP");

function collectText(node) {
  if (!node) return "";
  if (node._text !== undefined && node.children && node.children.length === 0) return node._text;
  if (node.children && node.children.length > 0) {
    return node.children.map(collectText).join("");
  }
  return node.textContent || "";
}

function createFakeElement(tag = "div", id = "") {
  const attrs = new Map();
  const classes = new Set();
  const listeners = new Map();
  const el = {
    tagName: tag.toUpperCase(),
    id,
    hidden: false,
    disabled: false,
    value: "",
    _text: "",
    innerHTML: "",
    scrollTop: 0,
    scrollHeight: 120,
    children: [],
    get textContent() {
      return el.children.length ? collectText(el) : el._text;
    },
    set textContent(val) {
      el._text = String(val ?? "");
      el.children = [];
    },
    get className() {
      return Array.from(classes).join(" ");
    },
    set className(val) {
      classes.clear();
      String(val || "").split(/\s+/).filter(Boolean).forEach((c) => classes.add(c));
    },
    classList: {
      add(...names) { names.forEach((n) => classes.add(n)); },
      remove(...names) { names.forEach((n) => classes.delete(n)); },
      toggle(name, force) {
        if (force === undefined) {
          if (classes.has(name)) { classes.delete(name); return false; }
          classes.add(name); return true;
        }
        if (force) classes.add(name); else classes.delete(name);
        return Boolean(force);
      },
      contains(name) { return classes.has(name); },
    },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatch(type, event = {}) {
      (listeners.get(type) || []).forEach((fn) => fn(event));
    },
    appendChild(child) {
      el.children.push(child);
      return child;
    },
    querySelectorAll() { return []; },
    querySelector(selector) {
      const m = /\[data-msg-id="([^"]+)"\]\s+\.demo-msg-body/.exec(selector);
      if (m) {
        const article = el.children.find((c) => c.getAttribute && c.getAttribute("data-msg-id") === m[1]);
        if (article) {
          return article.children.find((c) => c.classList && c.classList.contains("demo-msg-body")) || null;
        }
      }
      return null;
    },
    remove() {},
    scrollIntoViewCalled: false,
    scrollIntoView() { el.scrollIntoViewCalled = true; },
  };
  return el;
}

function bootLandingDemo({ hash = "", reducedMotion = true } = {}) {
  const ids = [
    "demo",
    "demo-step-label",
    "demo-step-counter",
    "demo-progressbar",
    "demo-progress-fill",
    "demo-pause-btn",
    "demo-skip-btn",
    "demo-restart-btn",
    "demo-play-btn",
    "demo-complete-cta",
    "demo-sources-list",
    "demo-sources-count",
    "demo-chat-log",
    "demo-chat-input",
    "demo-chat-form",
    "demo-send-btn",
    "demo-stop-btn",
    "demo-mode-pill",
    "demo-composer-status",
    "connectionBadge",
    "what-sent-scope-badge",
    "what-sent-summary",
    "what-sent-preview",
    "landing-status",
  ];
  const byId = new Map(ids.map((id) => [id, createFakeElement("div", id)]));
  byId.get("demo-complete-cta").hidden = true;
  byId.get("demo-stop-btn").hidden = true;

  const docListeners = new Map();
  const winListeners = new Map();
  const queuedTimers = [];
  let timerSeq = 1;

  const document = {
    documentElement: createFakeElement("html"),
    activeElement: null,
    getElementById(id) { return byId.get(id) || null; },
    createElement(tag) { return createFakeElement(tag); },
    createTextNode(text) { return { _text: String(text), textContent: String(text), children: [] }; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener(type, fn) { docListeners.set(type, fn); },
  };

  const window = {
    location: { hash },
    localStorage: {
      _map: new Map(),
      getItem(k) { return this._map.has(k) ? this._map.get(k) : null; },
      setItem(k, v) { this._map.set(k, String(v)); },
      removeItem(k) { this._map.delete(k); },
    },
    matchMedia: () => ({ matches: reducedMotion }),
    setTimeout(fn, delay) {
      const id = timerSeq++;
      queuedTimers.push({ id, fn, delay, cleared: false });
      return id;
    },
    clearTimeout(id) {
      const t = queuedTimers.find((item) => item.id === id);
      if (t) t.cleared = true;
    },
    addEventListener(type, fn) { winListeners.set(type, fn); },
  };

  vm.runInNewContext(demoSource, { window, document, URL, AbortController, TextDecoder, Math, Date, Set, console });
  docListeners.get("DOMContentLoaded")();

  function flushAllTimers() {
    let guard = 0;
    while (guard++ < 500) {
      const next = queuedTimers.find((t) => !t.cleared);
      if (!next) break;
      next.cleared = true;
      next.fn();
    }
  }

  return { window, byId, flushAllTimers };
}

// 1. Validate URL checks
const unitEnv = bootLandingDemo();
assert.equal(unitEnv.window.PrismAI.demo.validateOllamaUrl("http://localhost:11434").isRemote, false);
assert.equal(unitEnv.window.PrismAI.demo.validateOllamaUrl("https://ollama.example.test").isRemote, true);
assert.throws(() => unitEnv.window.PrismAI.demo.validateOllamaUrl("http://remote.example.test:11434"), /Remote HTTP/);
assert.throws(() => unitEnv.window.PrismAI.demo.validateOllamaUrl("https://user:pass@ollama.example.test"), /credentials/);

// 2. #demo hash autostarts walkthrough and progresses cleanly to Step 4
const hashEnv = bootLandingDemo({ hash: "#demo", reducedMotion: true });
assert.equal(hashEnv.byId.get("demo").scrollIntoViewCalled, true, "#demo hash should scroll demo into view on load");
hashEnv.flushAllTimers();
assert.equal(hashEnv.byId.get("demo-step-counter").textContent, "Step 4 of 4");
assert.equal(hashEnv.byId.get("demo-complete-cta").hidden, false, "CTA must appear at step 4");
assert.equal(hashEnv.byId.get("demo-sources-count").textContent, "3 / 3 loaded");

// 3. Pause, Resume, Skip, Restart, and Chips
const ctrlEnv = bootLandingDemo({ reducedMotion: false });
ctrlEnv.window.startDemo({ scroll: true });
assert.equal(ctrlEnv.byId.get("demo").scrollIntoViewCalled, true);
assert.equal(ctrlEnv.byId.get("demo-step-counter").textContent, "Step 1 of 4");
ctrlEnv.window.PrismAI.demo.pauseOrResumeDemo();
assert.match(ctrlEnv.byId.get("demo-step-label").textContent, /\(Paused\)/);
ctrlEnv.window.PrismAI.demo.pauseOrResumeDemo();
assert.doesNotMatch(ctrlEnv.byId.get("demo-step-label").textContent, /\(Paused\)/);
assert.equal(ctrlEnv.byId.get("demo-step-counter").textContent, "Step 2 of 4");
ctrlEnv.window.PrismAI.demo.skipStep();
ctrlEnv.flushAllTimers();
assert.equal(ctrlEnv.byId.get("demo-step-counter").textContent, "Step 4 of 4");

ctrlEnv.window.PrismAI.demo.handleChipClick("compare");
ctrlEnv.flushAllTimers();
assert.match(ctrlEnv.byId.get("demo-chat-log").textContent, /Scope & focus/);
ctrlEnv.window.PrismAI.demo.handleChipClick("draft");
ctrlEnv.flushAllTimers();
assert.match(ctrlEnv.byId.get("demo-chat-log").textContent, /Automated research assistants/);
ctrlEnv.window.PrismAI.demo.handleChipClick("verify");
ctrlEnv.flushAllTimers();
assert.match(ctrlEnv.byId.get("demo-chat-log").textContent, /Verification checklist/);

ctrlEnv.window.PrismAI.demo.restartDemo();
ctrlEnv.flushAllTimers();
assert.equal(ctrlEnv.byId.get("demo-step-counter").textContent, "Step 4 of 4");

console.log("Landing demo unit tests passed: autostart, Pause/Resume/Skip/Restart, chips, URL validation, and CSP checks.");
