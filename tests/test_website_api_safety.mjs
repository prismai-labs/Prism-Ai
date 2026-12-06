import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../js/api-connections.js", import.meta.url), "utf8");
function boot({ overrides = {}, approveRemote = false, response = { message: { content: "live response" } } } = {}) {
  const values = new Map();
  values.set("prism_ai_api_runtime_v2", JSON.stringify(overrides));
  const calls = [];
  const confirmations = [];
  const window = {
    location: { origin: "https://prismai-labs.github.io" },
    sessionStorage: {
      getItem(key) { return values.get(key) ?? null; },
      setItem(key, value) { values.set(key, value); },
      removeItem(key) { values.delete(key); }
    },
    confirm(message) { confirmations.push(message); return approveRemote; }
  };
  const context = {
    window, URL, URLSearchParams, console,
    fetch: async (url, options) => {
      calls.push({ url: String(url), options });
      return { ok: true, json: async () => response, text: async () => "" };
    }
  };
  vm.runInNewContext(source, context, { filename: "api-connections.js" });
  return { api: window.PrismAI.api, calls, confirmations };
}

const defaults = boot();
const studioDefaults = defaults.api.getConfig().studioAI;
assert.equal(studioDefaults.cloudProvider, "openai", "Studio provider must match the configured OpenAI-compatible URL");
assert.equal(studioDefaults.cloudModel, "gpt-4o-mini");

const remoteHttp = boot({ overrides: { chatAI: { mode: "ollama", ollamaUrl: "http://ollama.example.test/api/chat" } } });
await assert.rejects(remoteHttp.api.sendChatCompletion({ workspaceMode: "chat", messages: [{ role: "user", content: "secret" }] }), /must use HTTPS remotely/);
assert.equal(remoteHttp.calls.length, 0, "remote HTTP Ollama must be blocked before any network request");

const remoteDenied = boot({ overrides: { chatAI: { mode: "ollama", ollamaUrl: "https://ollama.example.test/api/chat" } }, approveRemote: false });
await assert.rejects(remoteDenied.api.sendChatCompletion({ workspaceMode: "chat", messages: [{ role: "user", content: "secret" }] }), /not approved/);
assert.equal(remoteDenied.confirmations.length, 1, "remote Ollama must request explicit consent");
assert.equal(remoteDenied.calls.length, 0, "declining remote consent must prevent network access");

const remoteApproved = boot({ overrides: { chatAI: { mode: "ollama", ollamaUrl: "https://ollama.example.test/api/chat" } }, approveRemote: true });
const remoteResult = await remoteApproved.api.sendChatCompletion({ workspaceMode: "chat", messages: [{ role: "user", content: "hello" }] });
assert.equal(remoteResult.content, "live response");
assert.equal(remoteApproved.calls[0].options.redirect, "error", "remote endpoint redirects must be rejected");

const local = boot({ overrides: { chatAI: { mode: "ollama", ollamaUrl: "http://localhost:11434/api/chat" } } });
await local.api.sendChatCompletion({ workspaceMode: "chat", messages: [{ role: "user", content: "hello" }] });
assert.equal(local.calls.length, 1, "loopback HTTP Ollama must remain available");
assert.equal(local.confirmations.length, 0, "loopback traffic should not prompt for remote-server consent");

const insecureCloud = boot({ overrides: { chatAI: { mode: "cloud", cloudUrl: "http://api.example.test/chat", cloudApiKey: "test-key" } } });
await assert.rejects(insecureCloud.api.sendChatCompletion({ workspaceMode: "chat", messages: [{ role: "user", content: "secret" }] }), /must use HTTPS/);
assert.equal(insecureCloud.calls.length, 0, "cloud endpoints must be HTTPS before content or keys are sent");

const secureCloud = boot({ overrides: { chatAI: { mode: "cloud", cloudUrl: "https://api.example.test/v1/chat/completions", cloudApiKey: "test-key", cloudProvider: "openai" } } });
await secureCloud.api.sendChatCompletion({ workspaceMode: "chat", messages: [{ role: "user", content: "hello" }] });
assert.equal(secureCloud.calls[0].options.redirect, "error", "cloud endpoints must not silently follow redirects");

const credentialUrl = boot({ overrides: { chatAI: { mode: "cloud", cloudUrl: "https://user:pass@api.example.test/chat" } } });
await assert.rejects(credentialUrl.api.sendChatCompletion({ workspaceMode: "chat", messages: [{ role: "user", content: "secret" }] }), /cannot embed credentials/);
assert.equal(credentialUrl.calls.length, 0, "credentials embedded in endpoint URLs must be rejected");

console.log("Chat + Studio API safety tests passed: provider defaults, remote Ollama consent, loopback, redirects and cloud HTTPS.");
