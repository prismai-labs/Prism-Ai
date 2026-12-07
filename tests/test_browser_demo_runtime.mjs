import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { boot, aiKey, workspaceKey } from "./demo-harness.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const source = readFileSync(`${root}/demo.js`, "utf8");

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
assert.equal(savedProjects.projects[savedProjects.active].messages.length, 4, "rapid repeat submits must not duplicate a chat turn");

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


const tourSource = readFileSync(`${root}/demo-tour.js`, "utf8");
const tourCss = readFileSync(`${root}/demo-tour.css`, "utf8");
const browserDemoHtml = readFileSync(`${root}/browser-demo.html`, "utf8");
const siteHomeHtml = readFileSync(`${root}/index.html`, "utf8");
const pagesHtml = readFileSync(`${root}/docs/index.html`, "utf8");
const demoCss = readFileSync(`${root}/demo.css`, "utf8");
assert.ok(browserDemoHtml.includes('url=index.html#demo'), "browser-demo.html should redirect to index.html#demo");
assert.ok(browserDemoHtml.includes('src="js/redirect-demo.js"'), "browser-demo.html should load the clean JS redirect");
assert.ok(browserDemoHtml.includes('src="assets/images/prism-mark.svg"'), "redirect page should show the official Prism mark asset");
assert.ok(browserDemoHtml.includes('rel="icon" type="image/svg+xml" href="assets/images/prism-mark.svg"'), "redirect page should use the Prism mark as its browser tab icon");
assert.ok(siteHomeHtml.includes('data-start-demo'), "the main homepage should start the demo in-page without redirecting");
assert.ok(!siteHomeHtml.includes('href="browser-demo.html"'), "the homepage must not redirect away to browser-demo.html");
assert.ok(siteHomeHtml.includes('id="demo"'), "the homepage should host the embedded #demo workspace");
assert.ok(siteHomeHtml.includes('src="js/landing-demo.js"'), "the homepage should load the in-page demo walkthrough controller");
assert.ok(siteHomeHtml.includes('href="assets/images/prism-mark.svg"'), "the site homepage should use the official Prism mark as its browser tab icon");
assert.ok(pagesHtml.includes('rel="icon" type="image/svg+xml" href="../assets/images/prism-mark.svg"'), "GitHub Pages should use the Prism mark as its browser tab icon");
assert.ok(browserDemoHtml.includes('href="index.html"'), "the redirect page should provide a return link to the main website");
assert.ok(siteHomeHtml.includes('id="connectionBadge"'), "the homepage should show connection/sample mode status");

assert.ok(!siteHomeHtml.includes('src="demo.js"'), "the marketing homepage must not load the legacy demo bundle");
assert.ok(siteHomeHtml.includes('id="site-primary-nav"'), "the site should expose primary navigation");
assert.ok(siteHomeHtml.includes('data-menu-toggle'), "the site should expose a mobile navigation toggle");
assert.ok(pagesHtml.includes('src="../assets/images/prism-mark.svg"'), "GitHub Pages workspace should show the Prism mark asset");
assert.ok(demoCss.includes("@keyframes prism-ambient-drift"), "the workspace should include subtle ambient motion");
assert.ok(demoCss.includes("@keyframes prism-view-arrive"), "view transitions should animate into place");
assert.ok(demoCss.includes("@media (prefers-reduced-motion: reduce)"), "all motion should respect reduced-motion preferences");
assert.ok(siteHomeHtml.includes('<meta charset="UTF-8"'), "the marketing website should declare its encoding");
assert.ok(!siteHomeHtml.includes('<script src="demo.js"'), "the marketing website should not bundle another copy of the demo app");
assert.ok(pagesHtml.includes('href="../demo.css"'), "GitHub Pages workspace should load the refreshed design system");
assert.ok(pagesHtml.includes('href="../demo-tour.css"'), "GitHub Pages workspace should load tour styles");
for (const view of ["Chat", "Perspectives", "Projects", "Settings"]) {
  assert.ok(tourSource.includes(`view: '${view}'`), `tour should explain ${view}`);
}
assert.ok(tourSource.includes("showModal()"), "tour should use a native modal dialog");
assert.ok(tourSource.includes("Skip tour"), "the guided tour must be skippable");
assert.ok(tourSource.includes("aria-valuenow"), "tour progress should be announced accessibly");
assert.equal(tourSource.includes(".style."), false, "tour must not use inline style mutations under the demo CSP");
for (const step of [1, 2, 3, 4]) {
  assert.ok(tourCss.includes(`.step-${step} { width:`), `progress should support step ${step}`);
}
assert.ok(tourSource.includes('Try sample conversation'), "the final tour step should offer a hands-on next action");
assert.ok(tourSource.includes("document.getElementById('prismTourSample').hidden = index !== steps.length - 1"), "the sample action should appear only on the final step");
assert.ok(tourSource.includes("sampleAction.dataset.action = 'sample'"), "the final tour action should invoke the existing scripted sample flow");

assert.ok(source.includes("Open the full sample project"), "the landing page should clearly offer the expanded guided sample");
assert.ok(source.includes("new URL('assets/images/prism-mark.svg', document.currentScript.src)"), "the public landing page should resolve the Prism mark relative to the shared script");
assert.ok(source.includes('class="public-wordmark-mark"'), "the public landing navigation should display the faceted Prism logo");

const guidedJourney = boot();
guidedJourney.documentHandlers.click({ target: { dataset: { action: "sample" }, closest() { return this; } } });
const guidedState = JSON.parse(guidedJourney.values.get(workspaceKey));
const journeyProject = guidedState.projects.find((project) => project.id === "guided-research-journey");
assert.ok(journeyProject, "the sample action should create a dedicated guided research project");
assert.equal(guidedState.active, guidedState.projects.indexOf(journeyProject), "the guided project should become active");
assert.equal(journeyProject.messages.length, 8, "the guided project should contain a multi-turn conversation");
assert.equal(journeyProject.tasks.length, 5, "the guided project should include actionable research tasks");
assert.equal(journeyProject.sources.length, 3, "the guided project should include clearly labeled example source notes");
assert.match(journeyProject.draft, /Prioritizing street-tree investment/, "the guided project should include a substantive Markdown draft");
assert.match(journeyProject.sources[0].detail, /Fictional placeholder only/, "sample source notes must not be mistaken for verified sources");
assert.ok(guidedJourney.elements.get("panel").classList.contains("collapsed") === false, "the sample should open with the project panel available");

console.log("Browser runtime tests passed: AI safety, workspace behavior, and guided-tour integration.");


// The page policy cannot use frame-ancestors in a meta tag, so the script refuses
// to initialise inside another site's frame.
const framedRun = boot({ framed: true });
assert.match(
  framedRun.elements.get("view").innerHTML,
  /will not run inside another site frame/,
  "a framed workspace should explain why it stopped"
);
assert.equal(
  framedRun.values.has(workspaceKey),
  false,
  "a framed workspace must not load or save projects"
);
assert.deepEqual(framedRun.fetchCalls, [], "a framed workspace must not contact an AI endpoint");
assert.ok(
  framedRun.elements.get("view").innerHTML.includes('rel="noopener noreferrer"'),
  "the frame notice should link out safely"
);
assert.ok(source.includes("function isFramedByAnotherPage()"), "the frame guard should stay in place");

console.log("Frame guard tests passed: the workspace refuses to initialise inside a foreign frame.");
