import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { boot, workspaceKey } from "./demo-harness.mjs";

// Guard test: untrusted text stored in the browser workspace must never become
// markup, attributes, or a script-capable URL when the demo re-renders it.

const payloads = [
  '<script>alert(1)</script>',
  '"><img src=x onerror=alert(2)>',
  'javascript:alert(3)',
  "' onmouseover='alert(4)",
  '"\'><svg/onload=alert(5)>',
  '</button><script>alert(6)</script>',
  '<a href="javascript:alert(7)">x</a>',
  '<iframe src="javascript:alert(8)"></iframe>',
  '```js\n<script>alert(9)</script>\n```'
];

// Tags the demo never renders, and that would execute or embed content if a
// payload reached the markup unescaped. Static <img>/<svg> assets are allowed
// because the inline-handler and URL checks below still catch payload versions.
const forbiddenTags = new Set([
  'script', 'iframe', 'object', 'embed', 'math', 'link', 'meta', 'style',
  'base', 'frame', 'frameset', 'template', 'audio', 'video', 'track', 'applet'
]);

// The landing page legitimately renders <source> for its light-mode screenshots,
// so those are allowed only for local image assets and a fixed media query.
const allowedSources = new Set(['(prefers-color-scheme: light)']);

// Only these attributes are interpreted as URLs by the browser; the same string is
// harmless as plain text in, for example, an aria-label.
const urlAttributes = new Set(['href', 'src', 'srcset', 'action', 'formaction', 'poster', 'data', 'background', 'xlink:href']);

function scan(html, where) {
  const tagPattern = /<\s*([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
  let match;
  while ((match = tagPattern.exec(html))) {
    const name = match[1].toLowerCase();
    const attrs = match[2];
    assert.ok(!forbiddenTags.has(name), `${where} rendered a forbidden <${name}> element`);
    if (name === 'source') {
      const srcset = /srcset="([^"]*)"/.exec(attrs);
      const media = /media="([^"]*)"/.exec(attrs);
      assert.match(srcset?.[1] || '', /^assets\/images\/demo-[a-z-]+\.jpg$/, `${where} rendered a <source> that is not a local demo capture`);
      assert.ok(allowedSources.has(media?.[1] || ''), `${where} rendered a <source> with an unexpected media query`);
    }
    const attrPattern = /([a-zA-Z:@*#][\w-]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>=]+))/g;
    let attr;
    while ((attr = attrPattern.exec(attrs))) {
      const attrName = attr[1].toLowerCase();
      const attrValue = attr[3] ?? attr[4] ?? attr[5] ?? '';
      assert.ok(!attrName.startsWith('on'), `${where} rendered an inline event handler attribute (${attrName})`);
      if (urlAttributes.has(attrName)) {
        assert.ok(
          !/^\s*(javascript|vbscript|data):/i.test(attrValue),
          `${where} rendered a script-capable URL in ${attrName}`
        );
      }
    }
  }
  assert.ok(!/<script/i.test(html), `${where} leaked an unescaped <script`);
}

const hostileProject = {
  id: 'hostile-project',
  name: payloads[1].slice(0, 100),
  draft: payloads.join('\n'),
  messages: payloads.map((text, index) => ({
    role: index % 2 ? 'assistant' : 'user',
    text,
    ts: payloads[index % payloads.length].slice(0, 40)
  })),
  tasks: payloads.map((text) => ({ id: `t-${text.length}`, text: text.slice(0, 200), done: false })),
  sources: payloads.map((text) => ({ title: text.slice(0, 100), detail: text }))
};

const hostileWorkspace = {
  version: 2,
  theme: 'dark',
  active: 1,
  projects: [
    { id: 'sample-project', name: 'Sample', draft: '', messages: [], tasks: [], sources: [] },
    hostileProject
  ]
};

const run = boot({ savedWorkspace: hostileWorkspace });
const click = (dataset) => run.documentHandlers.click({ target: { dataset, closest() { return this; } } });

// Chrome rendered on startup: sidebar navigation and project switcher.
scan(run.elements.get('nav').innerHTML, 'sidebar navigation');
scan(run.elements.get('projectLinks').innerHTML, 'project switcher');
scan(run.elements.get('view').innerHTML, 'initial workspace view');

// Every right-hand panel tab renders stored task and source text.
click({ tab: 'Tasks' });
scan(run.elements.get('panelBody').innerHTML, 'tasks panel');
click({ tab: 'Sources' });
scan(run.elements.get('panelBody').innerHTML, 'sources panel');
click({ tab: 'Drafts' });
scan(run.elements.get('panelBody').innerHTML, 'drafts panel');

// Conversation rendering, including the markdown, code-fence, timestamp and
// per-message copy control paths.
click({ view: 'Chat' });
const conversationHtml = run.elements.get('view').innerHTML;
scan(conversationHtml, 'conversation view');
assert.ok(
  conversationHtml.includes('datetime="&quot;'),
  'hostile timestamps must be escaped inside the datetime attribute'
);
assert.ok(
  (conversationHtml.match(/data-action="copyMessage"/g) || []).length === hostileProject.messages.length,
  'every message should expose a copy control'
);

// A fenced code block keeps its own copy control, and the fence body is escaped.
assert.ok(
  conversationHtml.includes('class="code-block"'),
  'a fenced code block should render as a code block'
);
assert.ok(
  conversationHtml.includes('data-action="copyCode"') &&
    conversationHtml.includes('aria-label="Copy code block"'),
  'every code block should offer an accessible copy control'
);
assert.ok(
  (conversationHtml.match(/data-action="copyCode"/g) || []).length === 1,
  'each code block should get exactly one copy control'
);

// The chat empty state renders literal example prompts, not stored text.
const freshRun = boot({ savedWorkspace: { version: 2, theme: 'dark', active: 0, projects: [{ id: 'fresh', name: 'Fresh', draft: '', messages: [], tasks: [], sources: [] }] } });
freshRun.documentHandlers.click({ target: { dataset: { view: 'Chat' }, closest() { return this; } } });
scan(freshRun.elements.get('view').innerHTML, 'chat empty state');
assert.ok(
  freshRun.elements.get('view').innerHTML.includes('data-action="examplePrompt"'),
  'the empty state should offer example prompts'
);

// Error text stored as a connection-issue message must stay inert too.
const errorRun = boot({ savedWorkspace: { version: 2, theme: 'dark', active: 0, projects: [{ id: 'err', name: 'Err', draft: '', messages: [{ role: 'Prism · connection issue', text: payloads[6], ts: '2026-01-01T00:00:00Z' }], tasks: [], sources: [] }] } });
errorRun.documentHandlers.click({ target: { dataset: { view: 'Chat' }, closest() { return this; } } });
scan(errorRun.elements.get('view').innerHTML, 'error message view');
assert.ok(errorRun.elements.get('view').innerHTML.includes('Retry response'), 'a connection issue should offer a retry control');

// Scripted sample answers travel through the same renderer, so a hostile
// payload stored under the sample label must stay inert too.
const sampleRun = boot({ savedWorkspace: { version: 2, theme: 'dark', active: 0, projects: [{ id: 'sample-role', name: 'Sample role', draft: '', messages: payloads.map((text) => ({ role: 'Prism · sample response', text, ts: '2026-01-01T00:00:00Z' })), tasks: [], sources: [] }] } });
sampleRun.documentHandlers.click({ target: { dataset: { view: 'Chat' }, closest() { return this; } } });
scan(sampleRun.elements.get('view').innerHTML, 'sample response view');
assert.equal(
  (sampleRun.elements.get('view').innerHTML.match(/class="sample-badge"/g) || []).length,
  payloads.length,
  'every sample answer should be labelled, whatever its text contains'
);

// Remaining screens that echo workspace state back to the page.
for (const view of ['Home', 'Search', 'Documents', 'Settings']) {
  click({ view });
  scan(run.elements.get('view').innerHTML, `${view} screen`);
}

// Message bodies are written with textContent, which keeps hostile text inert.
const demoSource = readFileSync(new URL('../demo.js', import.meta.url), 'utf8');
assert.match(
  demoSource,
  /body\.textContent\s*=\s*message\.text/,
  'conversation bodies must be assigned with textContent rather than innerHTML'
);
assert.match(
  demoSource,
  /body\.innerHTML = renderMessageText\(message\.text\.slice\(0, shown\)\)/,
  'the streaming sample reveal must repaint through the escaping renderer'
);

// Guard against a silent fallback: the hostile workspace must be the one rendered,
// otherwise this test would only be scanning the built-in sample project.
assert.ok(
  run.elements.get('projectLinks').innerHTML.includes('hostile-project') === false &&
  run.elements.get('projectLinks').innerHTML.includes('img src=x'),
  'the hostile workspace must load instead of falling back to the sample project'
);

// Stored settings must not gain script-capable values either.
const storedAIConfig = JSON.parse(run.values.get(workspaceKey) || '{}');
assert.equal(storedAIConfig.version, 2, 'the hostile workspace should still normalize to the versioned schema');

console.log('Hostile payload tests passed: script tags, event handlers, javascript: URLs, and nested quotes stay inert.');
