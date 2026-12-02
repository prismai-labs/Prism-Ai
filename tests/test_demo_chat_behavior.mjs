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
  assert.equal(messages.length, 2, "a send should add a prompt and a reply");
  assert.match(messages[0].ts, /^\d{4}-\d{2}-\d{2}T/, "the user message should carry a timestamp");
  assert.match(messages[1].ts, /^\d{4}-\d{2}-\d{2}T/, "the reply should carry a timestamp");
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
  assert.equal(JSON.parse(declined.values.get(workspaceKey)).projects[0].messages.length, 2, "declining must keep the conversation");

  const accepted = boot({ savedWorkspace: JSON.parse(run.values.get(workspaceKey)), approveRemote: true });
  click(accepted, { action: "newchat" });
  assert.equal(JSON.parse(accepted.values.get(workspaceKey)).projects[0].messages.length, 0, "accepting should clear the conversation");
}

// 5. Empty state offers example prompts that fill and submit the composer.
{
  const run = boot();
  openChat(run);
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
  click(run, { action: "copyMessage", index: "0" });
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

console.log("Chat behaviour tests passed: send, keyboard, states, clearing, copying, growth, and scroll.");
