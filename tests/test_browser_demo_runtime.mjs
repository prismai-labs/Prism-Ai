import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = fileURLToPath(new URL("..", import.meta.url));
const source = readFileSync(`${root}/demo.js`, "utf8");
const aiKey = "prism-browser-ai-v1";
const workspaceKey = "prism-browser-demo-v2";

function boot({ savedAI, savedWorkspace, prefersLight = false, approveRemote = true, modelListText, failFirstChat = false } = {}) {
  const values = new Map([[aiKey, JSON.stringify(savedAI || { url: "http://localhost:11434", model: "", enabled: false })]]);
  if (savedWorkspace) values.set(workspaceKey, JSON.stringify(savedWorkspace));
  const elements = new Map();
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
    replaceChildren() {}, remove() {}, click() {}, focus() {}, select() {},
    showModal() { this.open = true; }, close() { this.open = false; },
    requestSubmit() {}, scrollTop: 0, scrollHeight: 0, value: "", textContent: "", innerHTML: "", isConnected: true
  };
  };
  const getElement = (id) => {
    if (!elements.has(id)) elements.set(id, makeElement(id));
    return elements.get(id);
  };
  const document = {
    getElementById: getElement,
    addEventListener(type, callback) { documentHandlers[type] = callback; },
    querySelector(selector) {
      if (selector === 'meta[name="theme-color"]') return getElement("themeMeta");
      if (selector === ".top") return getElement("top");
      if (selector === '[data-action="connectAI"]') return getElement("connectButton");
      if (selector === "#view .tiny" || selector === "#draftWordCount") return getElement("draftWordCount");
      return getElement(selector);
    },
    querySelectorAll() { return []; },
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
    location: { origin: "https://prismai-labs.github.io", pathname: "/Prism-Ai/" },
    navigator: {}, innerWidth: 1280,
    window: {
      matchMedia: (query) => ({ matches: prefersLight && query === "(prefers-color-scheme: light)" }),
      addEventListener() {}
    },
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
    setTimeout, clearTimeout, console
  };
  vm.runInNewContext(source, context, { filename: "demo.js" });
  return { context, values, elements, documentHandlers, fetchCalls, fetchOptions, confirmations };
}

const savedRemote = boot({ savedAI: { url: "https://ollama.example.test", model: "remote-model", enabled: true } });
assert.deepEqual(savedRemote.fetchCalls, [], "a saved remote endpoint must not be contacted on startup");
assert.equal(JSON.parse(savedRemote.values.get(aiKey)).enabled, false, "remote auto-connect must be disabled in saved settings");
assert.match(savedRemote.elements.get("composerStatus").textContent, /Sample mode/);

const manualRemote = boot({ savedAI: { url: "https://ollama.example.test", model: "remote-model", enabled: false } });
manualRemote.context.document.getElementById("ollamaUrl").value = "https://ollama.example.test";
manualRemote.documentHandlers.click({ target: { dataset: { action: "connectAI" }, closest() { return this; } } });
await new Promise((resolve) => setImmediate(resolve));
assert.equal(manualRemote.confirmations.length, 1, "manual remote connect must request consent");
assert.match(manualRemote.confirmations[0], /ollama\.example\.test/);
assert.deepEqual(manualRemote.fetchCalls, ["https://ollama.example.test/api/tags"]);
assert.equal(manualRemote.fetchOptions[0].redirect, "error", "endpoint redirects must be rejected");
assert.equal(JSON.parse(manualRemote.values.get(aiKey)).enabled, true);
assert.equal(JSON.parse(manualRemote.values.get(aiKey)).version, 1, "saved AI settings should use the versioned schema");

const invalidAIConfig = boot({
  savedAI: { url: "http://localhost:11434", model: "test-model", enabled: false, token: "unexpected" }
});
assert.deepEqual(invalidAIConfig.fetchCalls, [], "unrecognized AI settings must never trigger a connection");
assert.match(invalidAIConfig.elements.get("view").innerHTML, /Saved AI settings were invalid and have been reset/);
assert.equal(invalidAIConfig.elements.get("view").attributes["aria-live"], "off", "conversation content must not live-announce streamed tokens");

const versionedAIConfig = boot({
  savedAI: { version: 1, url: "http://localhost:11434", model: "test-model", enabled: false }
});
assert.doesNotMatch(versionedAIConfig.elements.get("view").innerHTML, /Saved AI settings were invalid/);
assert.deepEqual(versionedAIConfig.fetchCalls, [], "valid versioned local settings should load without contacting Ollama");

const ipv6Loopback = boot({ savedAI: { url: "http://localhost:11434", model: "test-model", enabled: false } });
ipv6Loopback.context.document.getElementById("ollamaUrl").value = "http://[::1]:11434";
ipv6Loopback.documentHandlers.click({ target: { dataset: { action: "connectAI" }, closest() { return this; } } });
await new Promise((resolve) => setImmediate(resolve));
assert.equal(ipv6Loopback.fetchCalls[0], "http://localhost:11434/api/tags", "IPv6 loopback should normalize to the CSP-allowed localhost origin");
assert.equal(JSON.parse(ipv6Loopback.values.get(aiKey)).url, "http://localhost:11434");

const deniedRemote = boot({ savedAI: { url: "https://ollama.example.test", model: "", enabled: false }, approveRemote: false });
deniedRemote.context.document.getElementById("ollamaUrl").value = "https://ollama.example.test";
deniedRemote.documentHandlers.click({ target: { dataset: { action: "connectAI" }, closest() { return this; } } });
await new Promise((resolve) => setImmediate(resolve));
assert.equal(deniedRemote.confirmations.length, 1);
assert.deepEqual(deniedRemote.fetchCalls, [], "declining consent must prevent network access");

const insecureRemote = boot({ savedAI: { url: "http://localhost:11434", model: "", enabled: false } });
insecureRemote.context.document.getElementById("ollamaUrl").value = "http://ollama.example.test";
insecureRemote.documentHandlers.click({ target: { dataset: { action: "connectAI" }, closest() { return this; } } });
await new Promise((resolve) => setImmediate(resolve));
assert.deepEqual(insecureRemote.fetchCalls, [], "remote HTTP must be rejected before network access");
assert.equal(insecureRemote.confirmations.length, 0, "remote HTTP must not be offered as a consent option");

const oversizedModelList = boot({ savedAI: { url: "http://localhost:11434", model: "", enabled: false }, modelListText: " ".repeat(1048577) });
oversizedModelList.context.document.getElementById("ollamaUrl").value = "http://localhost:11434";
oversizedModelList.documentHandlers.click({ target: { dataset: { action: "connectAI" }, closest() { return this; } } });
await new Promise((resolve) => setImmediate(resolve));
assert.equal(JSON.parse(oversizedModelList.values.get(aiKey)).enabled, false, "an oversized model response must not enable the connection");

const doubleSubmit = boot();
doubleSubmit.elements.get("input").value = "A single intentional message";
const submitHandler = doubleSubmit.elements.get("composer").handlers.submit;
const submitEvent = { preventDefault() {} };
await Promise.all([submitHandler(submitEvent), submitHandler(submitEvent)]);
const savedProjects = JSON.parse(doubleSubmit.values.get("prism-browser-demo-v2"));
assert.equal(savedProjects.projects[savedProjects.active].messages.length, 2, "rapid repeat submits must not duplicate a chat turn");

const themeToggle = boot();
assert.equal(themeToggle.elements.get("themeToggle").textContent, "☼");
themeToggle.documentHandlers.click({ target: { dataset: { action: "toggleTheme" }, closest() { return this; } } });
assert.equal(themeToggle.context.document.documentElement.dataset.theme, "light");
assert.equal(JSON.parse(themeToggle.values.get(workspaceKey)).theme, "light", "manual theme selection should persist");
assert.equal(themeToggle.elements.get("themeToggle").attributes["aria-pressed"], "true");

const systemTheme = boot({ prefersLight: true });
assert.equal(systemTheme.context.document.documentElement.dataset.theme, "light", "a new workspace should follow the system theme");

const mobileCta = boot();
mobileCta.documentHandlers.click({ target: { dataset: { action: "dismissMobileCta" }, closest() { return this; } } });
assert.equal(mobileCta.elements.get("mobileLandingCta").hidden, true, "the mobile download prompt should dismiss without blocking the page");
assert.equal(mobileCta.elements.get("mobileCtaDock").hidden, true, "dismissing the mobile prompt should release its reserved space");

const mobileMenu = boot();
mobileMenu.documentHandlers.click({ target: { dataset: { action: "menu" }, closest() { return this; } } });
assert.equal(mobileMenu.elements.get("sidebar").classList.contains("open"), true);
assert.ok(mobileMenu.elements.has("drawerScrim"), "opening mobile navigation should add a dismissible scrim");
mobileMenu.documentHandlers.keydown({ key: "Escape", preventDefault() {} });
assert.equal(mobileMenu.elements.get("sidebar").classList.contains("open"), false, "Escape should close mobile navigation");

const publicMenu = boot();
publicMenu.documentHandlers.click({ target: { dataset: { action: "publicMenu" }, closest() { return this; } } });
assert.equal(publicMenu.elements.get(".public-nav").classList.contains("menu-open"), true);
assert.equal(publicMenu.elements.get(".public-menu-toggle").attributes["aria-expanded"], "true");
publicMenu.documentHandlers.keydown({ key: "Escape", preventDefault() {} });
assert.equal(publicMenu.elements.get(".public-nav").classList.contains("menu-open"), false, "Escape should close the public navigation");
assert.equal(publicMenu.elements.get(".public-menu-toggle").attributes["aria-expanded"], "false");

const keyboardDialog = boot();
keyboardDialog.documentHandlers.click({ target: { dataset: { action: "search" }, closest() { return this; } } });
assert.equal(keyboardDialog.elements.get("dialog").open, true);
keyboardDialog.documentHandlers.keydown({ key: "Escape", preventDefault() {} });
assert.equal(keyboardDialog.elements.get("dialog").open, false, "Escape should close dialogs");

const codeMessage = boot({
  savedWorkspace: {
    version: 2,
    projects: [{
      id: "code-project",
      name: "Code sample",
      messages: [
        { role: "You", text: "Show code." },
        { role: "Prism · test-model", text: '```js\nalert("x")\n```\n<img src=x onerror=alert(1)>' }
      ],
      draft: "",
      tasks: [],
      sources: []
    }],
    active: 0,
    theme: "dark"
  }
});
codeMessage.documentHandlers.click({ target: { dataset: { view: "Chat" }, closest() { return this; } } });
const renderedCode = codeMessage.elements.get("view").innerHTML;
assert.match(renderedCode, /class="code-block"/, "fenced AI code should get a readable code container");
assert.match(renderedCode, /&lt;img src=x onerror=alert\(1\)&gt;/, "HTML-like AI output must remain escaped");
assert.doesNotMatch(renderedCode, /<img src=x onerror=/, "code rendering must not turn AI text into HTML");

const retry = boot({
  savedAI: { url: "http://localhost:11434", model: "test-model", enabled: false },
  failFirstChat: true
});
retry.context.document.getElementById("ollamaUrl").value = "http://localhost:11434";
retry.documentHandlers.click({ target: { dataset: { action: "connectAI" }, closest() { return this; } } });
await new Promise((resolve) => setImmediate(resolve));
await new Promise((resolve) => setImmediate(resolve));
assert.equal(JSON.parse(retry.values.get(aiKey)).enabled, true, "local Ollama should connect for the retry test");
retry.elements.get("input").value = "Retry this request";
await retry.elements.get("composer").handlers.submit(submitEvent);
let retryState = JSON.parse(retry.values.get("prism-browser-demo-v2"));
let retryMessages = retryState.projects[retryState.active].messages;
assert.equal(retryMessages.at(-1).role, "Prism · connection issue");
assert.doesNotMatch(retryMessages.at(-1).text, /private server detail/, "raw server errors must not be shown");
retry.documentHandlers.click({ target: { dataset: { action: "retryChat" }, closest() { return this; } } });
await new Promise((resolve) => setImmediate(resolve));
await new Promise((resolve) => setImmediate(resolve));
retryState = JSON.parse(retry.values.get("prism-browser-demo-v2"));
retryMessages = retryState.projects[retryState.active].messages;
assert.equal(retryMessages.at(-1).text, "Recovered response", "retry should replace the failed response with a successful one");
assert.equal(retry.fetchCalls.filter((url) => url.endsWith("/api/chat")).length, 2);
assert.equal(retry.elements.get("announce").textContent, "Response complete.", "stream completion should be announced once in the separate status region");

console.log("Browser runtime tests passed: endpoint validation, bounded discovery, duplicate-submit protection, and response retry.");
