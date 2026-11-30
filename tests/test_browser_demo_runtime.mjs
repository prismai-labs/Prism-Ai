import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = fileURLToPath(new URL("..", import.meta.url));
const source = readFileSync(`${root}/demo.js`, "utf8");
const aiKey = "prism-browser-ai-v1";

function boot({ savedAI, approveRemote = true } = {}) {
  const values = new Map([[aiKey, JSON.stringify(savedAI || { url: "http://localhost:11434", model: "", enabled: false })]]);
  const elements = new Map();
  const documentHandlers = {};
  const fetchCalls = [];
  const confirmations = [];
  const makeElement = (id) => ({
    id, dataset: {}, classList: { toggle() {}, add() {}, remove() {} },
    addEventListener(type, callback) { this.handlers ||= {}; this.handlers[type] = callback; },
    querySelector() { return getElement("submitButton"); },
    setAttribute() {}, append() {}, remove() {}, click() {}, focus() {}, select() {},
    showModal() { this.open = true; }, close() { this.open = false; },
    requestSubmit() {}, scrollTop: 0, scrollHeight: 0, value: "", textContent: "", innerHTML: ""
  });
  const getElement = (id) => {
    if (!elements.has(id)) elements.set(id, makeElement(id));
    return elements.get(id);
  };
  const document = {
    getElementById: getElement,
    addEventListener(type, callback) { documentHandlers[type] = callback; },
    querySelector() { return getElement("themeMeta"); },
    querySelectorAll() { return []; },
    createElement(tag) { return makeElement(tag); },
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
    confirm(message) { confirmations.push(message); return approveRemote; },
    fetch: async (url) => { fetchCalls.push(String(url)); return { ok: true, json: async () => ({ models: [{ name: "test-model" }] }) }; },
    setTimeout, clearTimeout, console
  };
  vm.runInNewContext(source, context, { filename: "demo.js" });
  return { context, values, elements, documentHandlers, fetchCalls, confirmations };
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
assert.equal(JSON.parse(manualRemote.values.get(aiKey)).enabled, true);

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

console.log("Browser runtime security tests passed: remote reconnect, explicit consent, consent denial, and remote HTTP rejection.");
