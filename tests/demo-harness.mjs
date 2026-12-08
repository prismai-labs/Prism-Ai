import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = fileURLToPath(new URL("..", import.meta.url));
const source = readFileSync(`${root}/demo.js`, "utf8");
const aiKey = "prism-browser-ai-v1";
const workspaceKey = "prism-browser-demo-v2";

export function boot({ savedAI, savedWorkspace, prefersLight = false, prefersReducedMotion = false, approveRemote = true, modelListText, failFirstChat = false, framed = false, hash = "" } = {}) {
  const values = new Map([[aiKey, JSON.stringify(savedAI || { url: "http://localhost:11434", model: "", enabled: false })]]);
  if (savedWorkspace) values.set(workspaceKey, JSON.stringify(savedWorkspace));
  const elements = new Map();
  let activeElement = null;
  const documentHandlers = {};
  const fetchCalls = [];
  const fetchOptions = [];
  const confirmations = [];
  let chatFailuresRemaining = failFirstChat ? 1 : 0;
  const makeElement = (id) => {
    const classes = new Set();
    return {
    id, dataset: {}, classList: {
      toggle(name, force) {
        const next = force === undefined ? !classes.has(name) : force;
        if (next) classes.add(name);
        else classes.delete(name);
        return next;
      },
      add(name) { classes.add(name); },
      remove(name) { classes.delete(name); },
      contains(name) { return classes.has(name); }
    },
    addEventListener(type, callback) { this.handlers ||= {}; this.handlers[type] = callback; },
    querySelector() { return getElement("submitButton"); },
    querySelectorAll() { return []; },
    setAttribute(name, value) { this.attributes ||= {}; this.attributes[name] = String(value); }, append(node) { if (node && node.id) elements.set(node.id, node); },
    insertBefore(node) { if (node && node.id) elements.set(node.id, node); },
    replaceChildren() {}, remove() {}, click() { this.clicked = (this.clicked || 0) + 1; },
    focus() { activeElement = this; this.focused = (this.focused || 0) + 1; }, select() {},
    scrollIntoView(options) { this.scrolledWith = options; },
    contains(node) { return Boolean(node) && node === activeElement; },
    showModal() { this.open = true; }, close() { this.open = false; },
    requestSubmit() { this.submitRequests = (this.submitRequests || 0) + 1; },
    scrollTop: 0, scrollHeight: 0, clientHeight: 0, rows: 2, value: "", textContent: "", innerHTML: "", isConnected: true
  };
  };
  // The landing screenshots are declared in rendered markup, so the harness
  // collects them from the first render and lets the theme swap mutate them.
  const shots = [];
  const collectShots = (html) => {
    if (typeof html !== "string") return;
    const pattern = /<img class="benefit-shot" src="([^"]+)" data-shot-dark="([^"]+)" data-shot-light="([^"]+)"[^>]*>/g;
    let match;
    while ((match = pattern.exec(html))) {
      if (shots.some((shot) => shot.img.dataset.shotDark === match[2])) continue;
      const sources = [{ media: "(prefers-color-scheme: light)" }];
      const img = {
        dataset: { shotDark: match[2], shotLight: match[3] },
        attributes: { src: match[1] },
        getAttribute(name) { return this.attributes[name] ?? null; },
        setAttribute(name, value) { this.attributes[name] = String(value); },
        closest(tag) { return tag === "picture" ? { querySelectorAll: () => sources } : null; }
      };
      shots.push({ img, sources });
    }
  };
  const getElement = (id) => {
    if (!elements.has(id)) elements.set(id, makeElement(id));
    return elements.get(id);
  };
  const document = {
    getElementById: getElement,
    get activeElement() { return activeElement; },
    addEventListener(type, callback) { documentHandlers[type] = callback; },
    querySelector(selector) {
      if (selector === 'meta[name="theme-color"]') return getElement("themeMeta");
      if (selector === ".top") return getElement("top");
      if (selector === '[data-action="connectAI"]') return getElement("connectButton");
      if (selector === "#view .tiny" || selector === "#draftWordCount") return getElement("draftWordCount");
      return getElement(selector);
    },
    querySelectorAll(selector) {
      if (selector === "img[data-shot-dark]") return shots.map((shot) => shot.img);
      return [];
    },
    createElement(tag) { return makeElement(tag); },
    createTextNode(text) { return { textContent: text }; },
    body: { append() {} },
    documentElement: { dataset: {} }
  };
  const localStorage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
  const context = {
    document, localStorage, URL, Blob, TextDecoder, AbortController, Date, Math, JSON, Array, Object, String, Number, Boolean, Error,
    crypto: { randomUUID: () => "test-id" },
    location: { origin: "https://prismai-labs.github.io", pathname: "/Prism-Ai/", hash },
    navigator: { clipboard: { written: [], writeText(text) { this.written.push(String(text)); return Promise.resolve(); } } },
    innerWidth: 1280,
    window: {
      matchMedia: (query) => ({
        matches: query === "(prefers-reduced-motion: reduce)" ? prefersReducedMotion : (prefersLight && query === "(prefers-color-scheme: light)")
      }),
      addEventListener() {}
    },
    framed: Boolean(framed),
    confirm(message) { confirmations.push(message); return approveRemote; },
    fetch: async (url, options) => {
      fetchCalls.push(String(url));
      fetchOptions.push(options);
      if (String(url).endsWith("/api/chat")) {
        if (chatFailuresRemaining > 0) {
          chatFailuresRemaining -= 1;
          return { ok: false, status: 503, json: async () => ({ error: "private server detail" }) };
        }
        let read = false;
        const chunk = new TextEncoder().encode('{"message":{"content":"Recovered response"}}\n');
        return {
          ok: true,
          body: {
            getReader: () => ({
              async read() {
                if (read) return { done: true };
                read = true;
                return { done: false, value: chunk };
              },
              async cancel() {},
              releaseLock() {}
            })
          }
        };
      }
      return {
        ok: true,
        headers: { get: () => null },
        text: async () => modelListText || JSON.stringify({ models: [{ name: "test-model" }] })
      };
    },
    setTimeout, clearTimeout, console,
    // Sample answers are revealed on a short interval. The stub runs the
    // callback on the timer queue so tests can observe both the partial and the
    // finished state without waiting on wall-clock time.
    setInterval: (callback) => {
      const handle = { stopped: false, timer: null };
      const loop = () => {
        if (handle.stopped) return;
        callback();
        if (!handle.stopped) handle.timer = setTimeout(loop, 0);
      };
      loop();
      return handle;
    },
    clearInterval: (handle) => { if (handle) { handle.stopped = true; if (handle.timer) clearTimeout(handle.timer); } }
  };
  context.window.self = context.window;
  if (framed) context.window.top = { host: "https://example.test" };
  else context.window.top = context.window;
  context.framed = undefined;
  vm.runInNewContext(source, context, { filename: "demo.js" });
  collectShots(elements.get("view")?.innerHTML);
  return { context, values, elements, documentHandlers, fetchCalls, fetchOptions, confirmations, shots };
}

export { aiKey, workspaceKey };
