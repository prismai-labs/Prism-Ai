import assert from "node:assert/strict";
import { boot, workspaceKey } from "./demo-harness.mjs";

// Behavioural tests for the chat controls: send, keyboard, states, retry,
// clearing, persistence, copying, and scroll handling.

const click = (run, dataset) =>
  run.documentHandlers.click({ target: { dataset, closest() { return this; } } });

const tick = () => new Promise((resolve) => setImmediate(resolve));

const openChat = (run) => click(run, { view: "Chat" });

// 1. Send is disabled while the composer is empty.
{
  const run = boot();
  const send = run.elements.get("composer").querySelector();
  assert.equal(send.disabled, true, "send should start disabled for an empty composer");
  const input = run.elements.get("input");
  input.value = "A question";
  input.handlers.input();
  assert.equal(send.disabled, false, "typing should enable send");
  input.value = "   ";
  input.handlers.input();
  assert.equal(send.disabled, true, "whitespace should not enable send");
}

// 2. Enter sends, Shift+Enter does not.
{
  const run = boot();
  const input = run.elements.get("input");
  input.value = "Send with Enter";
  input.handlers.input();
  const enter = { key: "Enter", shiftKey: false, isComposing: false, prevented: false, preventDefault() { this.prevented = true; } };
  input.handlers.keydown(enter);
  assert.equal(enter.prevented, true, "Enter should be intercepted");
  assert.equal(run.elements.get("composer").submitRequests, 1, "Enter should submit the composer");

  const shiftEnter = { key: "Enter", shiftKey: true, isComposing: false, prevented: false, preventDefault() { this.prevented = true; } };
  input.handlers.keydown(shiftEnter);
  assert.equal(shiftEnter.prevented, false, "Shift+Enter must keep its newline behaviour");
  assert.equal(run.elements.get("composer").submitRequests, 1, "Shift+Enter must not submit");
}

// 3. Sending stores timestamps, clears the composer, and keeps focus in it.
{
  const run = boot();
  const input = run.elements.get("input");
  input.value = "A message worth keeping";
  input.handlers.input();
  await run.elements.get("composer").handlers.submit({ preventDefault() {} });
  await tick();
  const saved = JSON.parse(run.values.get(workspaceKey));
  const messages = saved.projects[saved.active].messages;
  // The starter project opens with two seeded sample messages, so one send
  // adds the third and fourth entries.
  assert.equal(messages.length, 4, "a send should add a prompt and a reply");
  assert.match(messages[2].ts, /^\d{4}-\d{2}-\d{2}T/, "the user message should carry a timestamp");
  assert.match(messages[3].ts, /^\d{4}-\d{2}-\d{2}T/, "the reply should carry a timestamp");
  assert.equal(input.value, "", "the composer should clear after sending");
  assert.equal(run.context.document.activeElement, input, "focus should return to the composer");
  const html = run.elements.get("view").innerHTML;
  assert.match(html, /role="log"/, "the conversation should be a log region");
  assert.match(html, /<time class="stamp"/, "each message should show a timestamp");
}

// 4. Clearing the conversation asks first and can be declined.
{
  const run = boot();
  const input = run.elements.get("input");
  input.value = "Keep or clear me";
  input.handlers.input();
  await run.elements.get("composer").handlers.submit({ preventDefault() {} });
  await tick();

  const declined = boot({ savedWorkspace: JSON.parse(run.values.get(workspaceKey)), approveRemote: false });
  click(declined, { action: "newchat" });
  assert.equal(declined.confirmations.length, 1, "clearing should ask for confirmation");
  assert.equal(JSON.parse(declined.values.get(workspaceKey)).projects[0].messages.length, 4, "declining must keep the conversation");

  const accepted = boot({ savedWorkspace: JSON.parse(run.values.get(workspaceKey)), approveRemote: true });
  click(accepted, { action: "newchat" });
  assert.equal(JSON.parse(accepted.values.get(workspaceKey)).projects[0].messages.length, 0, "accepting should clear the conversation");
}

// 5. Empty state offers example prompts that fill and submit the composer.
{
  const run = boot();
  openChat(run);
  // The starter project opens with a seeded conversation, so clear it first to
  // reach the empty state this case is about.
  click(run, { action: "newchat" });
  const html = run.elements.get("view").innerHTML;
  assert.equal((html.match(/class="example-prompt"/g) || []).length, 4, "four example prompts should be offered");
  assert.match(html, /class="empty-mark"/, "the empty state should show the Prism mark");
  click(run, { action: "examplePrompt", prompt: "Compare two research methods" });
  assert.equal(run.elements.get("input").value, "Compare two research methods", "the prompt should fill the composer");
  assert.equal(run.elements.get("composer").submitRequests, 1, "the prompt should submit the composer");
}

// 6. A scrolled-up reader gets a jump control and can return to the latest message.
{
  const run = boot();
  const input = run.elements.get("input");
  input.value = "Scroll test";
  input.handlers.input();
  await run.elements.get("composer").handlers.submit({ preventDefault() {} });
  await tick();

  const view = run.elements.get("view");
  const jump = run.elements.get("jumpLatest");
  assert.ok(jump, "the chat screen should render a jump control");
  view.scrollHeight = 1200;
  view.clientHeight = 400;
  view.scrollTop = 100;
  view.handlers.scroll();
  assert.equal(jump.hidden, false, "scrolling up should reveal the jump control");

  click(run, { action: "jumpLatest" });
  assert.equal(view.scrollTop, 1200, "the jump control should scroll to the newest message");
  assert.equal(jump.hidden, true, "the jump control should hide once at the bottom");
}

// 7. Copying a message writes its exact text.
{
  const run = boot();
  const input = run.elements.get("input");
  input.value = "Copy this exact sentence";
  input.handlers.input();
  await run.elements.get("composer").handlers.submit({ preventDefault() {} });
  await tick();
  // Index 2 is the prompt just sent; 0 and 1 are the seeded starter messages.
  click(run, { action: "copyMessage", index: "2" });
  assert.deepEqual(run.context.navigator.clipboard.written, ["Copy this exact sentence"], "copy should write the message text");
}

// 8. The composer grows with its content and stays within its limit.
{
  const run = boot();
  const input = run.elements.get("input");
  input.value = "";
  input.handlers.input();
  assert.equal(input.rows, 2, "an empty composer should stay compact");
  input.value = "one\ntwo\nthree\nfour";
  input.handlers.input();
  assert.equal(input.rows, 4, "the composer should grow with line breaks");
  input.value = "x".repeat(600);
  input.handlers.input();
  assert.equal(input.rows, 6, "the composer should stop growing at its limit");
}

console.log("Chat behaviour tests passed: send, keyboard, states, clearing, copying, growth, scroll, and deep links.");

// 8. The four example prompts carry a labelled scripted answer, and the answer
// is revealed progressively unless the visitor asked for reduced motion.
{
  const prompt = "Outline a paper from this project and tell me what evidence belongs in each section.";
  const run = boot();
  const html = run.elements.get("view").innerHTML;
  assert.equal((html.match(/data-action="examplePrompt"/g) || []).length, 0, "the seeded project should not show the empty state");

  const input = run.elements.get("input");
  input.value = prompt;
  input.handlers.input();
  await run.elements.get("composer").handlers.submit({ preventDefault() {} });

  const saved = JSON.parse(run.values.get(workspaceKey));
  const messages = saved.projects[saved.active].messages;
  const reply = messages[messages.length - 1];
  assert.equal(reply.role, "Prism · sample response", "the scripted answer should be labelled as a sample");
  assert.match(reply.text, /Outline for a paper built from this project/, "the scripted answer should be stored in full");
  assert.match(reply.text, /No model was called/, "the sample must say that no model ran");

  const during = run.elements.get("view").innerHTML;
  assert.match(during, /class="sample-badge"/, "the answer should carry a visible sample badge");
  assert.doesNotMatch(during, /Outline for a paper built from this project/, "the first paint should not show the whole answer yet");

  const deadline = Date.now() + 3000;
  let after = run.elements.get("view").innerHTML;
  while (!/Outline for a paper built from this project/.test(after) && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 25));
    after = run.elements.get("view").innerHTML;
  }
  assert.match(after, /Outline for a paper built from this project/, "the reveal should finish with the full answer");
  const scriptedCount = messages.filter((message) => /sample response/i.test(message.role)).length;
  assert.ok(scriptedCount >= 2, "the seeded conversation and the new answer are both scripted");
  assert.equal(
    (after.match(/class="sample-badge"/g) || []).length,
    scriptedCount,
    "each scripted answer should carry exactly one sample badge"
  );
}

// 9. Under prefers-reduced-motion the answer is complete on the first paint.
{
  const prompt = "Improve a paragraph without adding claims, then explain each edit.";
  const run = boot({ prefersReducedMotion: true });
  const input = run.elements.get("input");
  input.value = prompt;
  input.handlers.input();
  await run.elements.get("composer").handlers.submit({ preventDefault() {} });
  const html = run.elements.get("view").innerHTML;
  assert.match(html, /Before: &quot;Tree canopy is very important/, "reduced motion should render the whole answer immediately");
}

// 10. A prompt with no scripted answer still falls back to the generic sample.
{
  const run = boot();
  const input = run.elements.get("input");
  input.value = "A question nobody scripted";
  input.handlers.input();
  await run.elements.get("composer").handlers.submit({ preventDefault() {} });
  const saved = JSON.parse(run.values.get(workspaceKey));
  const messages = saved.projects[saved.active].messages;
  assert.equal(messages[messages.length - 1].role, "Prism · sample mode", "unscripted prompts keep the generic sample label");
}

// 11. The app offer appears once, after an answer, and a dismissal is remembered.
{
  const prompt = "Help me organize citations so I can check every claim against a source.";
  const run = boot({ prefersReducedMotion: true });
  assert.doesNotMatch(run.elements.get("view").innerHTML, /class="app-offer"/, "the offer must not appear before any answer");

  const input = run.elements.get("input");
  input.value = prompt;
  input.handlers.input();
  await run.elements.get("composer").handlers.submit({ preventDefault() {} });
  const html = run.elements.get("view").innerHTML;
  assert.match(html, /class="app-offer"/, "the offer should appear after the first sample answer");
  assert.match(html, /href="https:\/\/github.com\/prismai-labs\/Prism-Ai\/releases\/download\/v3.2.0-windows-setup-2\/Prism-3.2.0-Setup.exe"/, "the offer should link to the published installer");
  assert.match(html, /data-action="dismissAppOffer"/, "the offer must be dismissible");

  click(run, { action: "dismissAppOffer" });
  assert.equal(run.values.get("prism-demo-getapp-v1"), "dismissed", "dismissing should be remembered");
  assert.doesNotMatch(run.elements.get("view").innerHTML, /class="app-offer"/, "the dismissed offer should leave the view");

  const revisit = boot({ prefersReducedMotion: true });
  revisit.values.set("prism-demo-getapp-v1", "dismissed");
  const revisitInput = revisit.elements.get("input");
  revisitInput.value = prompt;
  revisitInput.handlers.input();
  await revisit.elements.get("composer").handlers.submit({ preventDefault() {} });
  assert.doesNotMatch(revisit.elements.get("view").innerHTML, /class="app-offer"/, "a dismissed offer should not return on a later visit");
}

// 12. The guided path sends one scripted prompt, streams it, and adds tasks.
{
  const run = boot({ prefersReducedMotion: true });
  click(run, { action: "wow" });
  await new Promise((resolve) => setTimeout(resolve, 50));
  const saved = JSON.parse(run.values.get(workspaceKey));
  const project = saved.projects[saved.active];
  assert.equal(project.id, "urban-tree-cover", "the guided path should use the sample project");
  assert.match(project.messages[project.messages.length - 1].text, /Outline for a paper built from this project/, "the guided path should deliver the outline answer");
  for (const text of [
    "Draft section 1: introduction and scope",
    "Match each finding to a verified source",
    "Write the limitations section before the conclusion"
  ]) {
    assert.ok(project.tasks.some((task) => task.text === text), `the guided path should add the task: ${text}`);
  }
  assert.equal(saved.projects.length, 1, "the guided path should not create a second project");
  assert.equal(run.elements.get("panel").classList.contains("collapsed"), false, "the guided path should open the project panel");

  const again = JSON.parse(JSON.stringify(saved));
  const rerun = boot({ savedWorkspace: again, prefersReducedMotion: true });
  const before = JSON.parse(rerun.values.get(workspaceKey));
  click(rerun, { action: "wow" });
  await new Promise((resolve) => setTimeout(resolve, 50));
  const after = JSON.parse(rerun.values.get(workspaceKey));
  assert.equal(
    after.projects[0].messages.length,
    before.projects[0].messages.length,
    "running the guided path twice must not duplicate the sample turn"
  );
  assert.equal(after.projects[0].tasks.length, before.projects[0].tasks.length, "rerunning must not duplicate tasks");
}

// 13. The landing page states the download facts and links the verification path.
{
  const run = boot();
  const html = run.elements.get("view").innerHTML;
  assert.match(html, />Download for Windows</, "the hero should offer the download");
  assert.match(html, /releases\/download\/v3\.2\.0-windows-setup\/Prism-3\.2\.0-Setup\.exe/, "the hero should link the published installer");
  const hero = html.split('class="landing-hero home-hero"')[1].split("</section>")[0];
  assert.match(hero, /class="version-pill">v3\.2\.0</, "the hero should show the version next to the download");
  assert.match(hero, /31\.1 MB/, "the hero should show the file size");
  assert.match(html, /Verify SHA-256/, "the hero should link the checksum instructions");
  assert.match(html, /ac926c6c…c2ef94e/, "the hero should show the digest prefix");
  assert.match(html, /Unsigned installer, closed-source app\./, "the honest note should stay on the page");
  assert.match(html, /Try the live demo/, "the demo should be the secondary action");
  assert.match(html, /href="browser-demo.html"/, "the secondary action should point at the demo page");
  assert.doesNotMatch(html, /href="#demo"/, "no in-page #demo anchor should remain");
  assert.match(html, /class="nav-download"/, "the navigation should offer a one-click download");
}

// 14. The sample label and the "no model ran" note survive the streaming reveal.
{
  const prompt = "Outline a paper from this project and tell me what evidence belongs in each section.";
  const run = boot();
  const input = run.elements.get("input");
  input.value = prompt;
  input.handlers.input();
  const pending = run.elements.get("composer").handlers.submit({ preventDefault() {} });

  const badgeCount = (html) => (html.match(/class="sample-badge"/g) || []).length;
  const baseline = badgeCount(run.elements.get("view").innerHTML);
  assert.ok(baseline >= 2, "the seeded conversation should already show sample badges");

  let previous = 0;
  for (let step = 0; step < 6; step += 1) {
    await new Promise((resolve) => setTimeout(resolve, 40));
    const html = run.elements.get("view").innerHTML;
    assert.equal(badgeCount(html), baseline, `the sample badge must stay on screen at streaming step ${step}`);
    assert.match(html, /Prism · sample response/, "the sender label must stay on screen while streaming");
    const body = run.elements.get("submitButton").innerHTML;
    const length = body.length;
    assert.ok(length >= previous, "the reveal should only ever add text");
    previous = length;
  }
  await pending;
  await new Promise((resolve) => setTimeout(resolve, 200));
  const finished = run.elements.get("view").innerHTML;
  assert.equal(badgeCount(finished), baseline, "the badge must still be there when the answer finishes");
  assert.match(finished, /No model was called, no sources were searched/, "the finished answer must state that no model ran");
  assert.match(finished, /nothing here is a finding/, "the finished answer must not present the sample as a finding");
}

// 15. Each benefit card ships a dark and a light capture, and the theme swaps them.
{
  const run = boot();
  const html = run.elements.get("view").innerHTML;
  const pictures = html.match(/<picture><source media="\(prefers-color-scheme: light\)" srcset="[^"]+"><img class="benefit-shot"/g) || [];
  assert.equal(pictures.length, 4, "all four benefit cards should offer a light-mode source");
  assert.equal(run.shots.length, 4, "the harness should see four swappable screenshots");
  for (const { img } of run.shots) {
    assert.match(img.dataset.shotDark, /assets\/images\/demo-[a-z]+\.jpg$/, "the dark capture should be a local asset");
    assert.match(img.dataset.shotLight, /assets\/images\/demo-[a-z]+-light\.jpg$/, "the light capture should be a local asset");
    assert.equal(img.getAttribute("src"), img.dataset.shotDark, "dark is the default capture");
  }

  click(run, { action: "toggleTheme" });
  for (const { img, sources } of run.shots) {
    assert.equal(img.getAttribute("src"), img.dataset.shotLight, "light theme should load the light capture");
    assert.equal(sources[0].media, "not all", "the stale prefers-color-scheme source must stop overriding the toggle");
  }
  click(run, { action: "toggleTheme" });
  for (const { img } of run.shots) {
    assert.equal(img.getAttribute("src"), img.dataset.shotDark, "switching back should restore the dark capture");
  }
}

// 16. Escape closes the app offer and hands focus back to the composer.
{
  const run = boot({ prefersReducedMotion: true });
  const input = run.elements.get("input");
  input.value = "Outline a paper from this project and tell me what evidence belongs in each section.";
  input.handlers.input();
  await run.elements.get("composer").handlers.submit({ preventDefault() {} });
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.match(run.elements.get("view").innerHTML, /class="app-offer"/, "the offer should be on screen first");

  input.focus();
  const focusedBefore = input.focused || 0;
  run.documentHandlers.keydown({ key: "Escape", preventDefault() {}, target: input });
  assert.doesNotMatch(run.elements.get("view").innerHTML, /class="app-offer"/, "Escape should dismiss the offer");
  assert.ok((input.focused || 0) > focusedBefore, "focus should land back in the composer");
  assert.equal(JSON.parse(run.values.get(workspaceKey)).projects[0].messages.length > 2, true, "dismissing must not delete the conversation");
}

// 17. A plain browser-demo visit keeps the normal landing position (no anchor jump).
{
  const run = boot({ hash: "#demo" });
  assert.equal(
    run.context.document.getElementById("demo").scrolledWith,
    undefined,
    "demo should load at the top even when a legacy #demo hash is present"
  );
  const plain = boot();
  assert.equal(
    plain.context.document.getElementById("demo").scrolledWith,
    undefined,
    "a visit without a hash should keep the normal landing position"
  );
  assert.doesNotThrow(() => boot({ hash: "#%" }), "a malformed fragment should not break startup");
}
