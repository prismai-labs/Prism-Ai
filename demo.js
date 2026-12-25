'use strict';

(() => {
  const $ = (id) => document.getElementById(id);
  const storageKey = 'prism-browser-demo-v2';

  // Download facts are taken from the latest published v3.2.0 security-update asset and the
  // committed SHA256SUMS file. Update all three together.
  // Release facts mirror release-manifest.json. The size label is derived from
  // the byte count so the page can never show a size the release does not have.
  const release = {
    version: '3.2.0',
    bytes: 31165988,
    sha256Short: 'ac926c6c…c2ef94e',
    installerUrl: 'https://github.com/prismai-labs/Prism-Ai/releases/download/v3.2.0-windows-setup-2/Prism-3.2.0-Setup.exe',
    sumsUrl: 'https://github.com/prismai-labs/Prism-Ai/blob/Main/SHA256SUMS',
    releaseUrl: 'https://github.com/prismai-labs/Prism-Ai/releases/latest',
    changelogUrl: 'https://github.com/prismai-labs/Prism-Ai/blob/Main/CHANGELOG.md',
    securityUrl: 'https://github.com/prismai-labs/Prism-Ai/security/advisories/new'
  };
  const downloadUrl = release.installerUrl;
  const sizeLabel = `${(release.bytes / 1000000).toFixed(1)} MB`;
  const aiStorageKey = 'prism-browser-ai-v1';
  const defaultOllamaUrl = 'http://localhost:11434';
  const maxFileSize = 1024 * 1024;
  const maxConversationMessages = 300;
  const maxGeneratedTokens = 2048;
  const maxHistoryContextChars = 48000;
  const maxStreamLineChars = 16384;
  const maxStreamBufferChars = 32768;
  const maxTagsResponseChars = 1048576;
  const maxDiscoveredModels = 100;
  const views = ['Home', 'Chat', 'Perspectives', 'Projects', 'Library', 'Settings'];
  const taskIdeas = ['Define the question', 'Review the sample outline', 'Revise the draft'];
  const perspectiveLenses = {
    Analytical: {
      purpose: 'Clarify the structure, assumptions, constraints, and measures that shape the question.',
      prompts: [
        'Which variables and constraints matter most?',
        'What evidence or measure would show whether an option is working?'
      ]
    },
    Creative: {
      purpose: 'Reframe the problem and surface alternatives beyond the obvious first solution.',
      prompts: [
        'What overlooked option or new framing could change the available choices?',
        'Can two existing ideas be combined into a better approach?'
      ]
    },
    Practical: {
      purpose: 'Translate options into resources, dependencies, trade-offs, and next steps.',
      prompts: [
        'What can be tried with the time, people, and budget available?',
        'What is the smallest useful experiment?'
      ]
    },
    Skeptical: {
      purpose: 'Stress-test claims, inspect missing evidence, and look for counterexamples.',
      prompts: [
        'What would make the preferred conclusion wrong?',
        'Which claims need verification or stronger supporting sources?'
      ]
    }
  };
  const starter = () => ({
    id: 'urban-tree-cover',
    name: 'Sample: Urban tree cover',
    messages: [
      {
        role: 'You',
        text: 'I want to explore how a city could decide which neighborhoods should receive more street trees. Where do I start?',
        ts: '2026-11-30T15:02:00.000Z'
      },
      {
        role: 'Prism · sample response',
        text: 'Start by writing one question you can answer with evidence: which neighborhoods should be prioritized, using which measures, over what period?\n\nThen collect comparable measures before you rank anything: canopy coverage, summer heat, how many people walk there, existing tree condition, and the budget to maintain new planting. Record the source, date, and scale for each one.\n\nSample response. No model was called and no sources were searched.',
        ts: '2026-11-30T15:02:04.000Z'
      }
    ],
    draft: 'Research plan\n\n1. Define a focused question about urban tree cover.\n2. Collect evidence from sources you review yourself.\n3. Build an outline that separates claims from evidence.\n4. Note limitations and unanswered questions.\n5. Revise the draft after checking every citation.\n\nFictional sample content. No research or source verification was performed.',
    tasks: taskIdeas.map((text, index) => ({ id: `sample-task-${index}`, text, done: false })),
    sources: [
      { title: 'Sample source card: urban tree cover', detail: 'Example metadata only. This preview did not retrieve or verify a source.' },
      { title: 'Sample note: measuring canopy', detail: 'A fictional research note for exploring the Library workflow.' }
    ]
  });
  const fresh = () => ({ version: 2, projects: [starter()], active: 0, theme: 'dark' });
  let state = fresh();
  let aiConfig = { url: defaultOllamaUrl, model: '', enabled: false };
  let aiModels = [];
  let aiConnection = { status: 'disconnected', message: 'Connect to Ollama to use a real model.' };
  let aiBusy = false;
  let aiAbortController = null;
  let aiStopRequested = false;
  let aiConnecting = false;
  let chatSubmitting = false;
  let importBusy = false;
  let screen = 'Home';
  let mode = 'Ask';
  let panelTab = 'Tasks';
  let toastTimer;
  let storageWarning = '';
  let recoveryBackup = null;
  let recoveryRequired = false;
  let perspectiveQuestion = 'How should a city decide where to add more street trees?';
  let selectedPerspectives = Object.keys(perspectiveLenses);
  let perspectiveResult = null;
  let perspectiveSaved = false;
  let saveStatus = 'Saved in this browser';
  let mobileCtaDismissed = false;
  let dialogReturnFocus = null;
  let mobileMenuReturnFocus = null;

  const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const prismMarkSrc = document.currentScript && document.currentScript.src
    ? new URL('assets/images/prism-mark.svg', document.currentScript.src).href
    : 'assets/images/prism-mark.svg';
  // Screenshot and icon paths resolve against the script, so the same demo works
  // at the site root and in its copy under docs/.
  const assetBase = (() => {
    try {
      return document.currentScript && document.currentScript.src
        ? new URL('.', document.currentScript.src)
        : new URL('.', window.location.href);
    } catch (error) {
      return null;
    }
  })();
  const assetUrl = (path) => (assetBase ? new URL(path, assetBase).href : path);

  const formatStamp = (value) => {
    const stamp = new Date(value);
    return Number.isNaN(stamp.getTime())
      ? ''
      : stamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  let chatStickToBottom = true;
  let lastChatMessageCount = -1;
  const chatIsNearBottom = (view) =>
    !view || view.scrollHeight - view.scrollTop - view.clientHeight < 80;
  function updateJumpLatest() {
    const jump = $('jumpLatest');
    const project = state.projects[state.active];
    if (jump) jump.hidden = chatStickToBottom || !project || !project.messages.length;
  }
  function scrollChatToLatest(force = false) {
    const view = $('view');
    if (view && (force || chatStickToBottom)) view.scrollTop = view.scrollHeight;
    updateJumpLatest();
  }

  // Grow the composer with its content by changing rows, never inline styles,
  // because the page policy sets style-src-attr to 'none'.
  function autoGrowInput() {
    const input = $('input');
    if (!input) return;
    const lines = String(input.value).split('\n')
      .reduce((total, line) => total + Math.max(1, Math.ceil(line.length / 56)), 0);
    input.rows = Math.min(6, Math.max(2, lines));
  }

  // Each prompt and sample answer is a literal: nothing here is interpolated
  // into markup, and every answer is labelled as a sample response.
  const sampleNote = 'Sample response. No model was called, no sources were searched, and nothing here is a finding.';
  const chatExamples = [
    {
      label: 'Summarize my source notes',
      prompt: 'Summarize the source notes in this project and list what each one cannot tell me.',
      reply: `I cannot read or summarize the notes themselves in this demo, so here is the structure to apply to each note.

For every source, record:
- the claim it actually supports
- method, sample, and date
- geographic and time scope
- what it does not cover
- where it conflicts with another note

The two cards in this project are placeholders. Replace them with material you have read, then fill these fields from the original text.

${sampleNote}`
    },
    {
      label: 'Outline my paper',
      prompt: 'Outline a paper from this project and tell me what evidence belongs in each section.',
      reply: `Outline for a paper built from this project:

1. Introduction: the question, why it matters, and the scope you chose.
2. Background: definitions and prior work you verified yourself.
3. Method: comparison units, measures, and how you handled missing data.
4. Findings: one theme per subsection, each tied to a source you read.
5. Discussion: what the evidence supports and where it is thin.
6. Limitations: coverage, data quality, and who may be missing.
7. Conclusion: the answer your evidence earns, plus next steps.

For each section, name the specific notes or dataset that will fill it before you start drafting.

${sampleNote}`
    },
    {
      label: 'Organize my citations',
      prompt: 'Help me organize citations so I can check every claim against a source.',
      reply: `A citation system you can audit:

- One source log with a stable key per source, for example author-year-shorttitle.
- One row per claim, with the source key, page or section, and the date you checked it.
- A status per claim: supported, partly supported, or unsupported.
- Draft text cites the key inline; the reference list is generated from the log.

Keep the log in the project so an export always travels with the draft. Never add a reference you have not opened.

${sampleNote}`
    },
    {
      label: 'Improve a paragraph',
      prompt: 'Improve a paragraph without adding claims, then explain each edit.',
      reply: `Before: "Tree canopy is very important for cities and there are many studies that show it helps with heat and also with people's health and it is a big issue for policy."

After: "Tree canopy affects urban heat and residents' health, and both are relevant to planting policy."

What changed:
- Removed "very" and "big issue", which carry no information.
- Replaced "many studies show" with a claim you can support or cut.
- Split the run-on sentence and put the causal words in one place.
- Kept the statement falsifiable so a reader can check it.

${sampleNote}`
    }
  ];

  const sampleByPrompt = new Map(chatExamples.map((example) => [example.prompt, example]));

  // Streaming reveal for scripted answers. The stored message always holds the
  // full text; the reveal only controls how much of it is painted.
  let sampleReveal = null;
  // The app offer appears once, after the visitor has actually received an
  // answer in this session. Dismissing it is remembered across visits.
  let appOfferMoment = false;
  const isSampleRole = (role) => /sample response|scripted example/i.test(String(role));

  const reduceMotion = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const sampleTextFor = (message, index) => {
    if (!sampleReveal || sampleReveal.index !== index) return message.text;
    return message.text.slice(0, sampleReveal.shown);
  };

  // The "Get the app" card is remembered outside the workspace schema so that
  // importing or exporting a project cannot change the demo's own UI state.
  const getAppKey = 'prism-demo-getapp-v1';
  const getAppDismissed = () => {
    try { return localStorage.getItem(getAppKey) === 'dismissed'; } catch (error) { return false; }
  };
  const dismissGetApp = () => {
    try { localStorage.setItem(getAppKey, 'dismissed'); } catch (error) { /* storage can be blocked */ }
  };

  function renderInline(value) {
    return esc(value)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  function renderTextBlock(value) {
    const lines = String(value).split(/\r?\n/);
    let html = '';
    let list = '';
    let paragraph = [];
    const flushParagraph = () => {
      if (!paragraph.length) return;
      html += `<p>${paragraph.map(renderInline).join('<br>')}</p>`;
      paragraph = [];
    };
    const closeList = () => {
      if (!list) return;
      html += `</${list}>`;
      list = '';
    };
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) { flushParagraph(); closeList(); continue; }
      let match = trimmed.match(/^[-*]\s+(.*)$/);
      if (match) {
        flushParagraph();
        if (list !== 'ul') { closeList(); html += '<ul>'; list = 'ul'; }
        html += `<li>${renderInline(match[1])}</li>`;
        continue;
      }
      match = trimmed.match(/^\d+[.)]\s+(.*)$/);
      if (match) {
        flushParagraph();
        if (list !== 'ol') { closeList(); html += '<ol>'; list = 'ol'; }
        html += `<li>${renderInline(match[1])}</li>`;
        continue;
      }
      closeList();
      match = trimmed.match(/^#{1,4}\s+(.*)$/);
      if (match) {
        flushParagraph();
        html += `<p class="msg-heading">${renderInline(match[1])}</p>`;
        continue;
      }
      match = trimmed.match(/^>\s?(.*)$/);
      if (match) {
        flushParagraph();
        html += `<blockquote>${renderInline(match[1])}</blockquote>`;
        continue;
      }
      paragraph.push(trimmed);
    }
    flushParagraph();
    closeList();
    return html;
  }

  function renderMessageText(value) {
    const text = String(value);
    const fence = /```([^\n`]*)\n([\s\S]*?)```/g;
    let output = '';
    let cursor = 0;
    let match;
    while ((match = fence.exec(text))) {
      output += renderTextBlock(text.slice(cursor, match.index));
      const language = match[1].trim() || 'Code';
      const code = match[2].replace(/\n$/, '');
      output += `<div class="code-block"><div class="code-block-header"><span>${esc(language)}</span><button type="button" data-action="copyCode" aria-label="Copy code block">Copy</button></div><pre><code>${esc(code)}</code></pre></div>`;
      cursor = fence.lastIndex;
    }
    return output + renderTextBlock(text.slice(cursor));
  }
  const current = () => state.projects[state.active];
  const wordCount = (text) => text.trim() ? text.trim().split(/\s+/).length : 0;
  const button = (label, action, extra = '') => `<button data-action="${action}" ${extra}>${esc(label)}</button>`;
  const setSaveStatus = (message, state = 'saved') => {
    saveStatus = message;
    let status = $('saveStatus');
    if (!status) {
      const header = document.querySelector('.top');
      if (header) {
        status = document.createElement('span');
        status.id = 'saveStatus';
        status.className = 'save-status';
        status.setAttribute('role', 'status');
        status.setAttribute('aria-live', 'polite');
        const badge = $('connectionBadge');
        header.insertBefore(status, badge || null);
      }
    }
    if (status) {
      status.textContent = message;
      status.dataset.state = state;
    }
  };
  const toast = (message, action) => {
    const notice = $('toast');
    notice.replaceChildren(document.createTextNode(message));
    notice.classList.toggle('success', /saved|restored|imported|exported|copied|connected|deleted|added/i.test(message));
    if (action) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'toast-action';
      button.textContent = action.label;
      button.addEventListener('click', () => {
        clearTimeout(toastTimer);
        notice.hidden = true;
        action.run();
      }, { once: true });
      notice.append(button);
    }
    notice.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { notice.hidden = true; }, action ? 8000 : 4500);
  };
  const blankProject = (name) => ({
    id: crypto.randomUUID ? crypto.randomUUID() : `project-${Date.now()}`,
    name,
    messages: [],
    draft: '',
    tasks: [],
    sources: []
  });

  function validateProject(project) {
    const allowed = ['id', 'name', 'messages', 'draft', 'tasks', 'sources'];
    const forbidden = /api.?key|token|secret|password|credential|authorization|cookie/i;
    const inspect = (value, depth = 0) => {
      if (depth > 8) throw new Error('The project file is nested too deeply.');
      if (Array.isArray(value)) {
        if (value.length > 300) throw new Error('The project contains too many items.');
        value.forEach((item) => inspect(item, depth + 1));
      } else if (value && typeof value === 'object') {
        Object.entries(value).forEach(([key, child]) => {
          if (forbidden.test(key)) throw new Error('Project files cannot contain credentials.');
          inspect(child, depth + 1);
        });
      } else if (typeof value === 'string' && value.length > 20000) {
        throw new Error('A project text field exceeds the 20,000-character limit.');
      }
    };
    inspect(project);
    if (!project || typeof project !== 'object' || Array.isArray(project) ||
        Object.keys(project).some((key) => !allowed.includes(key)) ||
        (project.id !== undefined && (typeof project.id !== 'string' || !project.id.trim() || project.id.length > 120)) ||
        typeof project.name !== 'string' || !project.name.trim() || project.name.length > 100 ||
        typeof project.draft !== 'string' || !Array.isArray(project.messages) ||
        project.messages.length > maxConversationMessages ||
        !Array.isArray(project.tasks) || !Array.isArray(project.sources)) {
      throw new Error('A project has an unsupported or invalid format.');
    }
    const messages = project.messages.map((message) => {
      if (!message || typeof message.role !== 'string' || typeof message.text !== 'string' ||
          message.role.length > 60 || message.text.length > 10000 ||
          (message.ts !== undefined && (typeof message.ts !== 'string' || message.ts.length > 40)) ||
          Object.keys(message).some((key) => !['role', 'text', 'ts'].includes(key))) {
        throw new Error('A conversation message is invalid.');
      }
      return message.ts
        ? { role: message.role, text: message.text, ts: message.ts }
        : { role: message.role, text: message.text };
    });
    const tasks = project.tasks.map((task) => {
      if (!task || typeof task.text !== 'string' || !task.text.trim() || task.text.length > 200 ||
          typeof task.done !== 'boolean' ||
          Object.keys(task).some((key) => !['id', 'text', 'done'].includes(key))) {
        throw new Error('A task is invalid.');
      }
      return { id: String(task.id || `task-${Math.random()}`), text: task.text, done: task.done };
    });
    const sources = project.sources.map((source) => {
      if (!source || typeof source.title !== 'string' || typeof source.detail !== 'string' ||
          Object.keys(source).some((key) => !['title', 'detail'].includes(key))) {
        throw new Error('A sample source card is invalid.');
      }
      return { title: source.title, detail: source.detail };
    });
    return {
      id: String(project.id || `project-${Date.now()}`),
      name: project.name.trim(),
      messages,
      draft: project.draft,
      tasks,
      sources
    };
  }

  function normalize(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value) || value.version !== 2 ||
        !Array.isArray(value.projects) || value.projects.length < 1 || value.projects.length > 20 ||
        !Number.isInteger(value.active) || value.active < 0 || value.active >= value.projects.length ||
        !['dark', 'light'].includes(value.theme) ||
        Object.keys(value).some((key) => !['version', 'projects', 'active', 'theme'].includes(key))) {
      throw new Error('Unsupported project file. Choose a Prism demo JSON export.');
    }
    const projects = value.projects.map(validateProject);
    const projectIds = projects.map((project) => project.id);
    if (new Set(projectIds).size !== projectIds.length) {
      throw new Error('This project file contains duplicate project IDs. Export a fresh backup from Prism and try again.');
    }
    return {
      version: 2,
      projects,
      active: value.active,
      theme: value.theme
    };
  }

  function save(replaceRecoveryBackup = false) {
    if (recoveryRequired && !replaceRecoveryBackup) {
      storageWarning = 'Saved project data could not be read and has been preserved. Download the recovery backup or explicitly replace it before saving new changes.';
      setSaveStatus('Not saved · recover the original data first', 'error');
      updatePrivacy();
      toast(storageWarning);
      return false;
    }
    setSaveStatus('Saving…', 'saving');
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      if (replaceRecoveryBackup) { recoveryBackup = null; recoveryRequired = false; }
      storageWarning = '';
      setSaveStatus('Saved in this browser');
      updatePrivacy();
      return true;
    } catch (error) {
      storageWarning = 'This browser could not save the latest changes. Check storage or privacy settings.';
      setSaveStatus('Could not save · check browser storage', 'error');
      updatePrivacy();
      toast(storageWarning);
      return false;
    }
  }

  async function retryLastResponse() {
    if (aiBusy || chatSubmitting) return;
    if (!aiConfig.enabled || aiConnection.status !== 'connected') {
      return toast('Reconnect to Ollama in Settings before retrying this response.');
    }
    const messages = current().messages;
    const failed = messages[messages.length - 1];
    const prompt = messages[messages.length - 2];
    if (!failed || failed.role !== 'Prism · connection issue' || !prompt || prompt.role !== 'You') {
      return toast('There is no interrupted response to retry.');
    }
    const removed = messages.splice(-2, 2);
    if (!save()) {
      messages.push(...removed);
      return;
    }
    chatSubmitting = true;
    updateAIChrome();
    try { await submitChat(prompt.text); }
    finally { chatSubmitting = false; updateAIChrome(); }
  }

  function load() {
    let saved = null;
    try {
      saved = localStorage.getItem(storageKey);
      if (saved) state = normalize(JSON.parse(saved));
      else {
        if (typeof window !== 'undefined' && window.matchMedia &&
            window.matchMedia('(prefers-color-scheme: light)').matches) state.theme = 'light';
        save();
      }
    } catch (error) {
      recoveryRequired = true;
      recoveryBackup = typeof saved === 'string' ? saved : null;
      state = fresh();
      storageWarning = recoveryBackup !== null
        ? 'Saved project data could not be read. The original stored text has been preserved. Download the recovery backup before replacing it.'
        : 'Saved project data could not be read. Automatic saving is paused because the original data could not be inspected.';
      setSaveStatus('Recovery needed · automatic saving paused', 'error');
      toast(storageWarning);
    }
    if (!recoveryRequired) setSaveStatus(saveStatus);
    setTheme(state.theme);
  }

  function updatePrivacy() {
    const label = $('privacyStatus');
    const settingsLabel = $('settingsPrivacyStatus');
    const remoteServer = !isLoopbackHost(new URL(aiConfig.url).hostname);
    const destination = remoteServer ? 'remote Ollama server' : 'local Ollama server';
    const message = storageWarning || (aiConnection.status === 'connected'
      ? `Projects stay in this browser. Chat prompts and recent conversation context are sent to your ${destination} at ${aiConfig.url}.`
      : 'Projects stay in this browser. No prompts are sent anywhere until you connect an AI model.');
    if (label) label.textContent = message;
    if (settingsLabel) settingsLabel.textContent = message;
  }

  function normalizeAIConfig(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Saved AI settings must be an object.');
    }
    const keys = Object.keys(value).sort().join(',');
    const legacy = keys === 'enabled,model,url';
    const versioned = keys === 'enabled,model,url,version' && value.version === 1;
    if (!legacy && !versioned) throw new Error('Saved AI settings use an unsupported schema.');
    if (typeof value.enabled !== 'boolean' || typeof value.model !== 'string' ||
        value.model.length > 200 || /[\u0000-\u001f\u007f]/.test(value.model)) {
      throw new Error('Saved AI settings contain an invalid model or enabled value.');
    }
    return {
      url: validateOllamaUrl(value.url),
      model: value.model,
      enabled: value.enabled
    };
  }

  function loadAIConfig() {
    try {
      const raw = localStorage.getItem(aiStorageKey);
      if (raw === null) return;
      aiConfig = normalizeAIConfig(JSON.parse(raw));
      const savedRemote = !isLoopbackHost(new URL(aiConfig.url).hostname);
      if (aiConfig.enabled && savedRemote) {
        aiConfig.enabled = false;
        aiConnection = { status: 'disconnected', message: `Saved remote endpoint ${aiConfig.url} was not reconnected. Select Connect and find models to review the destination and confirm again.` };
        saveAIConfig();
      } else if (aiConfig.enabled) {
        aiConnection = { status: 'connecting', message: 'Checking your saved local Ollama connection...' };
      }
    } catch {
      aiConfig = { url: defaultOllamaUrl, model: '', enabled: false };
      aiConnection = { status: 'error', message: 'Saved AI settings were invalid and have been reset. Re-enter the Ollama address and model in Settings.' };
    }
  }

  function saveAIConfig() {
    try {
      localStorage.setItem(aiStorageKey, JSON.stringify({ version: 1, ...aiConfig }));
      return true;
    } catch {
      toast('Browser storage could not save the AI settings.');
      return false;
    }
  }

  function isLoopbackHost(hostname) {
    const host = String(hostname || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
    return host === 'localhost' || host.endsWith('.localhost') || host === '127.0.0.1' || host === '::1';
  }

  function validateOllamaUrl(value) {
    let parsed;
    try { parsed = new URL(String(value || '').trim()); }
    catch { throw new Error('Enter a valid Ollama server address, such as http://localhost:11434.'); }
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password ||
        parsed.search || parsed.hash || !['', '/'].includes(parsed.pathname)) {
      throw new Error('Use an HTTP or HTTPS server address without a path, username, password, or query string.');
    }
    if (parsed.protocol === 'http:' && !isLoopbackHost(parsed.hostname)) {
      throw new Error('Remote Ollama servers must use HTTPS. For a local server, use http://localhost:11434.');
    }
    if (parsed.protocol === 'http:' && parsed.hostname === '[::1]') parsed.hostname = 'localhost';
    return parsed.origin;
  }

  function updateComposerCount() {
    const input = $('input');
    const count = $('composerCount');
    if (!count) return;
    const len = input ? String(input.value || '').length : 0;
    count.textContent = `${len} / 10000`;
  }

  function updateAIChrome() {
    const badge = $('connectionBadge');
    const composerStatus = $('composerStatus');
    const sendButton = $('composer')?.querySelector('button[type="submit"]');
    const input = $('input');
    const cancel = $('cancelAI');
    const connected = aiConnection.status === 'connected' && aiConfig.enabled && Boolean(aiConfig.model);
    if (badge) {
      badge.textContent = connected ? `${isLoopbackHost(new URL(aiConfig.url).hostname) ? 'Local' : 'Remote'} AI connected ? ${aiConfig.model}` : (aiConnection.status === 'connecting' ? 'Connecting to AI...' : 'Sample mode');
      badge.classList.toggle('connected', connected);
    }
    if (composerStatus) {
      const remoteServer = connected && !isLoopbackHost(new URL(aiConfig.url).hostname);
      composerStatus.textContent = aiBusy ? 'Prism is responding?'
        : connected ? `Live ${remoteServer ? 'remote' : 'local'} AI ? ${aiConfig.model}`
        : 'Sample mode ? connect Ollama in Settings for live AI';
    }
    if (sendButton) sendButton.disabled = aiBusy || chatSubmitting || !input || !String(input.value || '').trim();
    if (input) input.disabled = aiBusy || chatSubmitting;
    if (cancel) cancel.hidden = !aiBusy;
    const connect = document.querySelector('[data-action="connectAI"]');
    if (connect) connect.disabled = aiConnecting || aiConnection.status === 'connecting';
    document.querySelectorAll('[data-action="retryChat"]').forEach((retry) => {
      retry.disabled = aiBusy || chatSubmitting || (typeof navigator !== 'undefined' && navigator.onLine === false);
    });
    const view = $('view');
    if (view) view.setAttribute('aria-busy', String(aiBusy));
    if (composerStatus && typeof navigator !== 'undefined' && navigator.onLine === false) {
      composerStatus.textContent = 'Offline ? reconnect to your network, then retry';
    }
    updateComposerCount();
    updatePrivacy();
  }

  function announceStatus(message) {
    const liveRegion = $('announce');
    if (liveRegion) liveRegion.textContent = message;
  }

  async function connectAI(silent = false) {
    const urlField = $('ollamaUrl');
    const modelField = $('ollamaModel');
    try {
      const requestedUrl = validateOllamaUrl(urlField ? urlField.value : aiConfig.url);
      const remoteServer = !isLoopbackHost(new URL(requestedUrl).hostname);
      if (remoteServer && (silent || !confirm(`Remote AI privacy confirmation\n\nDestination: ${new URL(requestedUrl).host}\n\nYour prompts, recent conversation context, and (in Documents/Create modes) up to 8,000 characters of your current draft will be sent directly to this remote server. Prism does not operate or authenticate this server. Continue only if you control or trust it and it uses HTTPS.`))) {
        aiConfig.enabled = false;
        aiConnection = { status: 'disconnected', message: `Remote endpoint ${requestedUrl} requires your explicit confirmation before Prism can connect or send prompts.` };
        updateAIChrome();
        return;
      }
      aiConfig.url = requestedUrl;
      aiConnecting = true;
      aiConnection = { status: 'connecting', message: 'Checking Ollama and discovering installed models...' };
      updateAIChrome();
      if (!silent) render();
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      let response;
      try {
        response = await fetch(`${aiConfig.url}/api/tags`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
          redirect: 'error',
          signal: controller.signal
        });
      } finally { clearTimeout(timeout); }
      if (!response.ok) throw new Error(`Ollama returned HTTP ${response.status}. Check that the server is running.`);
      const contentLength = Number(response.headers && response.headers.get('content-length'));
      if (Number.isFinite(contentLength) && contentLength > maxTagsResponseChars) {
        throw new Error('The model list is too large to load safely. Check the Ollama server response.');
      }
      const responseText = await response.text();
      if (responseText.length > maxTagsResponseChars) {
        throw new Error('The model list is too large to load safely. Check the Ollama server response.');
      }
      const payload = JSON.parse(responseText);
      aiModels = Array.isArray(payload.models)
        ? payload.models.slice(0, maxDiscoveredModels).map((item) => item && (item.name || item.model)).filter((name) => typeof name === 'string' && name.length <= 200)
        : [];
      if (!aiModels.length) {
        aiConfig.enabled = false;
        aiConnection = { status: 'error', message: 'Ollama is running, but no models are installed yet. Install a model, then connect again.' };
        saveAIConfig();
        if (!silent) render();
        updateAIChrome();
        return;
      }
      if (!aiModels.includes(aiConfig.model)) aiConfig.model = aiModels[0];
      aiConfig.enabled = true;
      aiConnection = { status: 'connected', message: `Connected successfully. Found ${aiModels.length} installed model${aiModels.length === 1 ? '' : 's'}.` };
      saveAIConfig();
      if (!silent) toast(`Prism connected to Ollama. ${aiModels.length} model(s) ready.`);
    } catch (error) {
      aiConfig.enabled = false;
      aiModels = [];
      const detail = error && error.name === 'AbortError'
        ? 'Ollama did not respond within 10 seconds.'
        : (typeof navigator !== 'undefined' && navigator.onLine === false
          ? 'Your device appears to be offline.'
          : 'The browser could not connect to Ollama. Check the address, server, and browser access settings.');
      aiConnection = {
        status: 'error',
        message: `${detail} Start Ollama and allow https://prismai-labs.github.io in OLLAMA_ORIGINS if the browser blocks the request.`
      };
      saveAIConfig();
      if (!silent) toast('Could not connect to Ollama. Check the setup notes in Settings.');
    } finally {
      aiConnecting = false;
    }
    if (!silent && screen !== 'Settings') screen = 'Settings';
    render();
    updateAIChrome();
  }

  function disconnectAI() {
    if (aiAbortController) aiAbortController.abort();
    aiConfig.enabled = false;
    aiConnection = { status: 'disconnected', message: 'Disconnected. Your saved projects and drafts remain in this browser.' };
    saveAIConfig();
    render();
    toast('Ollama disconnected.');
  }

  function updateStreamingMessage(project, message, messageIndex) {
    if (screen !== 'Chat' || current().id !== project.id) return;
    const body = document.querySelector(`[data-message-index="${messageIndex}"] .body`);
    if (body) {
      body.textContent = message.text || 'Thinking';
      body.classList.toggle('thinking', !message.text);
    }
    const view = $('view');
    if (view && screen === 'Chat' &&
        view.scrollHeight - view.scrollTop - view.clientHeight < 80) {
      view.scrollTop = view.scrollHeight;
    }
  }

  function buildOllamaMessages(project) {
    const system = [
      'You are Prism, a thoughtful research and writing assistant.',
      'Be clear, practical, and honest. Structure answers with concise headings or numbered steps when useful.',
      'Never invent sources, URLs, quotations, citations, statistics, or claims of live research.',
      'This browser workspace has no web search or source-verification tool. In Research mode, help plan research and evaluate material the user provides, but clearly say you cannot perform a live web search.',
      'Do not claim to have read files or sources unless their contents are included in the conversation.',
      `Current project: ${project.name}. Workspace mode: ${mode}.`
    ];
    if (mode === 'Documents' || mode === 'Create') {
      system.push('The project draft below is user-provided working text. Help revise it only as requested and explain substantial changes.');
      system.push(`Current project draft (may be empty):\n${project.draft.slice(0, 8000)}`);
    }
    const history = project.messages.slice(0, -1).slice(-18).filter((item) => typeof item.text === 'string' && item.text.trim());
    let remaining = maxHistoryContextChars;
    const boundedHistory = [];
    for (const item of history.slice().reverse()) {
      if (remaining <= 0) break;
      const content = item.text.slice(-remaining);
      remaining -= content.length;
      boundedHistory.unshift({ role: item.role === 'You' ? 'user' : 'assistant', content });
    }
    return [
      { role: 'system', content: system.join('\n\n') },
      ...boundedHistory
    ];
  }

  async function streamOllamaChat(project, assistantMessage, messageIndex) {
    const controller = new AbortController();
    aiAbortController = controller;
    aiStopRequested = false;
    const timeout = setTimeout(() => controller.abort(), 180000);
    let reader = null;
    try {
      const response = await fetch(`${aiConfig.url}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson, application/json' },
        cache: 'no-store',
        redirect: 'error',
        signal: controller.signal,
        body: JSON.stringify({
          model: aiConfig.model,
          messages: buildOllamaMessages(project),
          stream: true,
          options: { temperature: 0.35, num_predict: maxGeneratedTokens }
        })
      });
      if (!response.ok) {
        let detail = '';
        try { detail = (await response.json()).error || ''; } catch {}
        throw new Error(detail || `Ollama returned HTTP ${response.status}.`);
      }
      if (!response.body || !response.body.getReader) throw new Error('This browser does not support streamed responses. Try a current version of Edge or Chrome.');
      reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      const consume = (line) => {
        if (!line.trim()) return;
        if (line.length > maxStreamLineChars) throw new Error('Ollama returned an oversized stream record. The response was stopped.');
        const chunk = JSON.parse(line);
        if (!chunk || typeof chunk !== 'object' || Array.isArray(chunk)) throw new Error('Ollama returned an invalid stream record.');
        if (typeof chunk.error === 'string' && chunk.error) throw new Error('The Ollama server reported an error. Check the selected model and server logs.');
        if (chunk.message !== undefined && (!chunk.message || typeof chunk.message !== 'object' || Array.isArray(chunk.message) ||
            (chunk.message.content !== undefined && typeof chunk.message.content !== 'string'))) {
          throw new Error('Ollama returned an invalid message record.');
        }
        const part = chunk.message && typeof chunk.message.content === 'string' ? chunk.message.content : '';
        if (part && assistantMessage.text.length < 10000) {
          assistantMessage.text += part.slice(0, 10000 - assistantMessage.text.length);
          updateStreamingMessage(project, assistantMessage, messageIndex);
        }
      };
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        if (buffer.length > maxStreamBufferChars) throw new Error('Ollama stream buffer exceeded the safety limit. The response was stopped.');
        const records = buffer.split('\n');
        buffer = records.pop() || '';
        records.forEach(consume);
        if (buffer.length > maxStreamLineChars) throw new Error('Ollama returned an oversized stream record. The response was stopped.');
      }
      buffer += decoder.decode();
      if (buffer.length > maxStreamLineChars) throw new Error('Ollama returned an oversized final stream record.');
      if (buffer.trim()) consume(buffer);
      if (!assistantMessage.text.trim()) throw new Error('Ollama returned an empty response. Check that the selected model is available.');
    } finally {
      clearTimeout(timeout);
      if (reader) {
        try { await reader.cancel(); } catch {}
        try { reader.releaseLock(); } catch {}
      }
      if (aiAbortController === controller) aiAbortController = null;
    }
  }

  function revealSampleAnswer(index, fullText) {
    appOfferMoment = true;
    if (reduceMotion()) {
      sampleReveal = null;
      render();
      return Promise.resolve();
    }
    const tokens = fullText.match(/\S+\s*/g) || [fullText];
    sampleReveal = { index, shown: 0 };
    render();
    const log = $('messageLog');
    if (log) log.setAttribute('aria-live', 'off');
    let step = 0;
    // Long answers reveal in larger chunks so the animation always finishes in
    // roughly a second instead of growing with the reply length.
    const chunk = Math.max(2, Math.ceil(tokens.length / 36));
    return new Promise((resolve) => {
      const timer = setInterval(() => {
        step += chunk;
        let shown = 0;
        for (let i = 0; i < Math.min(step, tokens.length); i += 1) shown += tokens[i].length;
        sampleReveal = { index, shown };
        const message = current().messages[index];
        const body = $('messageLog')
          ? $('messageLog').querySelector(`article.message[data-message-index="${index}"] .body`)
          : null;
        if (!message || !body) {
          clearInterval(timer);
          sampleReveal = null;
          render();
          resolve();
          return;
        }
        body.innerHTML = renderMessageText(message.text.slice(0, shown));
        if (chatIsNearBottom($('view'))) scrollChatToLatest();
        if (step >= tokens.length) {
          clearInterval(timer);
          sampleReveal = null;
          render();
          resolve();
        }
      }, 32);
    });
  }

  async function submitChat(text) {
    const project = current();
    if (project.messages.length + 2 > maxConversationMessages) {
      return toast(`This project has reached the ${maxConversationMessages}-message limit. Export a backup or start a new chat before continuing.`);
    }
    const selectedMode = mode;
    const userMessage = { role: 'You', text, ts: new Date().toISOString() };
    project.messages.push(userMessage);
    $('input').value = '';
    screen = 'Chat';
    const liveAI = aiConfig.enabled && aiConnection.status === 'connected' && Boolean(aiConfig.model);
    const scripted = liveAI ? null : sampleByPrompt.get(text);
    const assistantMessage = {
      role: liveAI ? `Prism · ${aiConfig.model}` : (scripted ? 'Prism · sample response' : 'Prism · sample mode'),
      text: liveAI ? '' : (scripted ? scripted.reply : reply(text)),
      ts: new Date().toISOString()
    };
    project.messages.push(assistantMessage);
    const messageIndex = project.messages.length - 1;
    if (selectedMode === 'Create' && !liveAI) project.draft = assistantMessage.text;
    if (!liveAI) {
      save();
      if (scripted) {
        revealSampleAnswer(messageIndex, assistantMessage.text);
      } else {
        render();
      }
      return;
    }
    aiBusy = true;
    let announcement = 'Response complete.';
    save();
    render();
    updateAIChrome();
    announceStatus('Generating response.');
    try {
      await streamOllamaChat(project, assistantMessage, messageIndex);
      if (selectedMode === 'Create' || selectedMode === 'Documents') {
        const nextDraft = assistantMessage.text;
        if (nextDraft.length <= 20000) project.draft = nextDraft;
        else toast('The AI response is too long to save as the project draft. Download or copy it from the chat instead.');
      }
      save();
    } catch (error) {
      const stopped = aiStopRequested && error && error.name === 'AbortError';
      announcement = stopped
        ? 'Response stopped. The partial reply is available in the conversation.'
        : 'Response interrupted. Check the message for next steps.';
      assistantMessage.role = stopped ? 'Prism · response stopped' : 'Prism · connection issue';
      const detail = error && error.name === 'AbortError'
        ? (stopped ? 'Response stopped.' : 'The response timed out.')
        : (typeof navigator !== 'undefined' && navigator.onLine === false
          ? 'Your device appears to be offline.'
          : 'The connection to Ollama was interrupted.');
      assistantMessage.text = !assistantMessage.text.trim()
        ? `${detail} Check the Ollama server and selected model in Settings, then try again.`
        : `${assistantMessage.text}\n\n[Connection interrupted: ${detail}]`;
      save();
    } finally {
      aiBusy = false;
      aiStopRequested = false;
      aiAbortController = null;
      render();
      updateAIChrome();
      announceStatus(announcement);
    }
  }

  function setTheme(theme) {
    state.theme = theme;
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = theme === 'light' ? '#f5f7fb' : '#0c0e13';
    updateBenefitShots();
    updateThemeToggle();
  }

  function updateBenefitShots() {
    document.querySelectorAll('img[data-shot-dark]').forEach((shot) => {
      const next = state.theme === 'light' ? shot.dataset.shotLight : shot.dataset.shotDark;
      // The <picture> source only covers the first paint; the in-app toggle is authoritative afterwards.
      shot.closest('picture')?.querySelectorAll('source').forEach((source) => {
        source.media = 'not all';
      });
      if (next && shot.getAttribute('src') !== next) shot.setAttribute('src', next);
    });
  }

  function setMobileMenu(open) {
    const sidebar = $('sidebar');
    if (!sidebar || sidebar.classList.contains('open') === open) return;
    if (open) {
      mobileMenuReturnFocus = document.activeElement;
      sidebar.classList.add('open');
      const main = document.querySelector('.main');
      if (main) main.inert = true;
      let scrim = $('drawerScrim');
      if (!scrim) {
        scrim = document.createElement('button');
        scrim.id = 'drawerScrim';
        scrim.type = 'button';
        scrim.className = 'drawer-scrim';
        scrim.dataset.action = 'closeMenu';
        scrim.setAttribute('aria-label', 'Close navigation');
        document.querySelector('.shell').insertBefore(scrim, sidebar.nextSibling);
      }
      const firstControl = sidebar.querySelector('button, a, input, [tabindex]:not([tabindex="-1"])');
      if (firstControl) firstControl.focus();
    } else {
      sidebar.classList.remove('open');
      const main = document.querySelector('.main');
      if (main) main.inert = false;
      const scrim = $('drawerScrim');
      if (scrim) scrim.remove();
      if (mobileMenuReturnFocus && mobileMenuReturnFocus.isConnected) mobileMenuReturnFocus.focus();
      mobileMenuReturnFocus = null;
    }
    document.querySelectorAll('[data-action="menu"]').forEach((button) => {
      button.setAttribute('aria-expanded', String(open));
    });
  }

  function updateThemeToggle() {
    const toggles = Array.from(document.querySelectorAll('[data-theme-toggle]'));
    if (!toggles.length) {
      const header = document.querySelector('.top');
      if (!header) return;
      let toggle = $('themeToggle');
      if (!toggle) {
        toggle = document.createElement('button');
        toggle.id = 'themeToggle';
        toggle.type = 'button';
        toggle.className = 'theme-toggle';
        const panelButton = document.querySelector('[data-action="panel"]');
        header.insertBefore(toggle, panelButton || null);
      }
      toggle.dataset.themeToggle = 'true';
      toggles.push(toggle);
    }
    const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
    toggles.forEach((toggle) => {
      toggle.dataset.action = 'toggleTheme';
      toggle.textContent = state.theme === 'dark' ? '☼' : '☾';
      toggle.setAttribute('aria-label', `Switch to ${nextTheme} theme`);
      toggle.setAttribute('aria-pressed', String(state.theme === 'light'));
      toggle.title = `Switch to ${nextTheme} theme`;
    });
  }

  function download(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderNav() {
    $('nav').innerHTML = views.map((view) =>
      `<button data-view="${view}" class="${screen === view ? 'active' : ''}" ${screen === view ? 'aria-current="page"' : ''}>${esc(view)}</button>`
    ).join('');
    $('projectLinks').innerHTML = state.projects.map((project, index) =>
      `<button data-project="${index}" title="${esc(project.name)}">${index === state.active ? '●' : '◇'} ${esc(project.name)}</button>`
    ).join('');
  }

  function renderPanel() {
    const project = current();
    const tabs = ['Tasks', 'Sources', 'Drafts'];
    $('tabs').innerHTML = tabs.map((tab) =>
      `<button data-tab="${tab}" class="${panelTab === tab ? 'active' : ''}" aria-pressed="${panelTab === tab}">${tab}</button>`
    ).join('');
    if (panelTab === 'Tasks') {
      $('panelBody').innerHTML = `<h3>Project tasks</h3>${project.tasks.map((task, index) =>
        `<div class="task"><input type="checkbox" data-task="${index}" aria-label="${esc(task.text)}" ${task.done ? 'checked' : ''}><span>${esc(task.text)}</span>${button('Remove task', 'removeTask', `data-index="${index}" aria-label="Remove ${esc(task.text)}"` )}</div>`
      ).join('')}<form id="taskForm" class="toolbar"><input id="taskText" name="task" autocomplete="off" maxlength="200" placeholder="Add a task…" aria-label="New task"><button class="primary">Add task</button></form>
      <p class="tiny">${project.tasks.filter((task) => task.done).length} of ${project.tasks.length} complete. Sample tasks are editable.</p>`;
    } else if (panelTab === 'Sources') {
      $('panelBody').innerHTML = `<h3>Sample sources</h3><p>These are fictional example cards, not search results.</p>${project.sources.map((source) =>
        `<article class="card"><h3>${esc(source.title)}</h3><p>${esc(source.detail)}</p></article>`
      ).join('') || '<p>No sample cards in this project.</p>'}`;
    } else {
      $('panelBody').innerHTML = `<h3>Markdown draft</h3><p>Editable text stored in this browser.</p>${button('Open draft editor', 'draft')}<p>${button('Export Markdown', 'exportDraft')}</p>`;
    }
  }

  const publicWorkflows = {
    research: {
      label: 'Research',
      title: 'Keep a research question and its working notes together.',
      summary: 'Prism Chat organizes the question, source notes, conversation, tasks, and Markdown draft in one project.',
      points: [
        ['Organize project notes and conversations in Prism Chat.', 'Research and Markdown guide', 'docs/research-workflow.md'],
        ['Connect live model help directly to Ollama; the browser demo has no web-search tool.', 'Browser demo guide', 'docs/browser-demo.md'],
        ['Check important claims and citations against original sources.', 'Browser demo limits', 'docs/browser-demo.md']
      ]
    },
    writing: {
      label: 'Writing',
      title: 'Move from notes to a draft you can review and export.',
      summary: 'The browser workspace edits Markdown. Prism Studio is a separate Windows application for LaTeX writing.',
      points: [
        ['Edit and export a Markdown draft in the browser workspace.', 'Browser demo guide', 'docs/browser-demo.md'],
        ['Use Prism Studio for LaTeX authoring and Tectonic PDF compilation.', 'LaTeX writing guide', 'docs/latex-workflow.md'],
        ['Check the current installer and platform requirements before installing.', 'Installation guide', 'docs/installation.md']
      ]
    },
    perspectives: {
      label: 'Plan',
      title: 'Compare different ways to approach the same question.',
      summary: 'Perspectives creates a locally assembled review brief; it is a planning aid, not research or an AI-generated conclusion.',
      points: [
        ['Compare analytical, creative, practical, and skeptical lenses.', 'Browser demo guide', 'docs/browser-demo.md'],
        ['Save the brief to the project draft or download it as Markdown.', 'Browser demo guide', 'docs/browser-demo.md'],
        ['Use the prompts to identify assumptions and evidence to verify.', 'Research and Markdown guide', 'docs/research-workflow.md']
      ]
    }
  };
  let activeWorkflow = 'research';
  let publicMenuOpen = false;

  function renderWorkflowPanel(workflowId) {
    const workflow = publicWorkflows[workflowId];
    return `<h3>${esc(workflow.title)}</h3><p>${esc(workflow.summary)}</p><ul class="workflow-points">${workflow.points.map(([point, guide, href]) =>
      `<li><span>${esc(point)}</span><a href="${href}">${esc(guide)}</a></li>`
    ).join('')}</ul>`;
  }

  function selectWorkflow(workflowId, restoreFocus = false) {
    if (!Object.prototype.hasOwnProperty.call(publicWorkflows, workflowId)) return;
    activeWorkflow = workflowId;
    document.querySelectorAll('[data-workflow-tab]').forEach((tab) => {
      const selected = tab.dataset.workflowTab === workflowId;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    const panel = $('workflowPanel');
    if (panel) {
      panel.innerHTML = renderWorkflowPanel(workflowId);
      panel.setAttribute('aria-labelledby', `workflow-tab-${workflowId}`);
    }
    if (restoreFocus) document.querySelector(`[data-workflow-tab="${workflowId}"]`)?.focus();
  }

  function setPublicMenu(open, restoreFocus = false) {
    publicMenuOpen = open;
    const nav = document.querySelector('.public-nav');
    const toggle = document.querySelector('.public-menu-toggle');
    if (nav) nav.classList.toggle('menu-open', open);
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    }
    if (!open && restoreFocus && toggle) toggle.focus();
  }

  function decodeFragment(value) {
    try { return decodeURIComponent(value); } catch { return ''; }
  }

  function focusLandingAnchor(link) {
    if (!link || typeof link.getAttribute !== 'function') return;
    const href = link.getAttribute('href');
    if (!href || !href.startsWith('#')) return;
    const destination = document.getElementById(decodeFragment(href.slice(1)));
    if (destination) {
      destination.setAttribute('tabindex', '-1');
      setTimeout(() => destination.focus(), 0);
    }
  }

  function applyLandingHash() {
    // Intentionally no-op: the demo should load at the top.
    // Kept as a hook so existing render() calls remain stable.
    return;
  }

  function renderLandingPreview() {
    const sample = starter();
    const question = 'Help me plan a question about urban tree cover.';
    const response = 'Example plan only. No AI or search was used. Start with a specific location and population, decide how you will measure tree cover, compare access across neighborhoods, and check each claim against original sources.';
    return `<div class="hero-preview" role="group" aria-label="Browser demo preview using a fictional scripted sample">
      <div class="preview-bar"><span class="preview-dot"></span><span class="preview-dot"></span><span class="preview-dot"></span><span class="preview-title">Browser demo · sample</span></div>
      <div class="preview-body">
        <aside class="preview-sidebar" aria-hidden="true"><strong>Prism</strong><span class="preview-active">Chat</span><span>Projects</span><span>Library</span></aside>
        <div class="preview-work">
          <div class="preview-project"><span class="eyebrow">FICTIONAL SAMPLE PROJECT</span><strong>${esc(sample.name)}</strong></div>
          <div class="preview-message"><span>You</span><p>${esc(question)}</p></div>
          <div class="preview-message preview-result"><span>Prism · scripted example</span><p>${esc(response)}</p></div>
          <div class="preview-status">Scripted example · no AI or source search</div>
        </div>
      </div>
    </div>`;
  }

  function render() {
    const project = current();
    if (screen !== 'Home') publicMenuOpen = false;
    if (typeof document !== 'undefined' && document.body && document.body.classList) {
      document.body.classList.toggle('public-home', screen === 'Home');
    }
    $('crumb').textContent = screen;
    $('composerArea').hidden = screen !== 'Chat';
    $('input').setAttribute('name', 'message');
    $('input').setAttribute('autocomplete', 'off');
    renderNav();
    let html = '';
    if (screen === 'Home') {
      html = `<nav class="public-nav${publicMenuOpen ? ' menu-open' : ''}" aria-label="Primary navigation">
        <a class="public-wordmark" href="#top" aria-label="Prism AI home"><img class="public-wordmark-mark" src="${esc(prismMarkSrc)}" alt="" width="34" height="34" aria-hidden="true"><strong>Prism</strong> <span>AI</span></a>
        <button type="button" class="public-menu-toggle" data-action="publicMenu" aria-expanded="${publicMenuOpen}" aria-label="${publicMenuOpen ? 'Close' : 'Open'} navigation">Menu</button>
        <div class="public-nav-links"><a class="nav-download" href="${esc(downloadUrl)}" target="_blank" rel="noopener noreferrer">Download</a><a href="browser-demo.html">Demo</a><a href="#workflows">Workflows</a><a href="security.html">Privacy</a></div>
        <button id="publicThemeToggle" type="button" class="theme-toggle public-theme-toggle" data-theme-toggle="true" data-action="toggleTheme" aria-label="Switch to light theme" aria-pressed="false" title="Switch to light theme">☼</button>
      </nav>
      <section class="landing-hero home-hero" id="top">
        <div class="hero-copy">
          <div class="hero-kicker">PRISM AI FOR WINDOWS</div>
          <h1>From scattered sources to a finished draft.</h1>
          <p class="hero-sub">Prism AI is a Windows workspace for research and academic writing. Keep sources, notes, and tasks with the draft, then write in Markdown or LaTeX with a local Ollama model or your own cloud API key.</p>
          <div class="landing-actions hero-actions">
            <a class="download-link download-primary" href="${esc(downloadUrl)}" target="_blank" rel="noopener noreferrer">Download for Windows</a>
            <a class="button-link" href="browser-demo.html">Try the live demo</a>
          </div>
          <p class="download-meta">
            <span class="version-pill">v${esc(release.version)}</span>
            <span>${esc(sizeLabel)}</span>
            <a href="${esc(release.sumsUrl)}" target="_blank" rel="noopener noreferrer">Verify SHA-256</a>
            <code class="digest">${esc(release.sha256Short)}</code>
          </p>
          <p class="download-note">Unsigned installer, closed-source app. Windows SmartScreen may warn you, so check the digest before you run it.</p>
          ${aiConnection.status === 'error' ? `<p class="notice" role="status">${esc(aiConnection.message)}</p>` : ''}
        </div>
        ${renderLandingPreview()}
      </section>
      <section class="landing-section" id="demo" aria-labelledby="demo-title">
        <div class="section-heading"><span class="eyebrow">Try it</span><h2 id="demo-title">Start with a guided sample project.</h2></div>
        <article class="demo-start-card">
          <div><span class="hero-kicker">FICTIONAL SAMPLE PROJECT</span><h3>Go from a broad question to a working research plan.</h3><p>Explore a complete sample project with a multi-turn conversation, editable task list, clearly labeled example source notes, a substantial Markdown draft, and a prefilled Perspectives review. Everything is fictional and stays in this browser.</p></div>
          <div class="landing-actions">${button('Start the sample chat', 'wow', 'class="primary"')}${button('Open the full sample project', 'sample')}${button('Create a project', 'newProject')}</div>
          <p class="tiny">The guided path takes about twenty seconds: one prompt, one sample answer, and the tasks it produces. Everything in it is scripted and labelled.</p>
        </article>
      </section>
      <section class="landing-section" aria-labelledby="benefits-title">
        <div class="section-heading"><span class="eyebrow">A focused workflow</span><h2 id="benefits-title">Keep the next step clear.</h2></div>
        <div class="benefit-grid">
          <article class="card benefit-card">
            <picture><source media="(prefers-color-scheme: light)" srcset="${assetUrl('assets/images/demo-chat-light.jpg')}"><img class="benefit-shot" src="${assetUrl('assets/images/demo-chat.jpg')}" data-shot-dark="${assetUrl('assets/images/demo-chat.jpg')}" data-shot-light="${assetUrl('assets/images/demo-chat-light.jpg')}" alt="Prism AI browser demo showing a conversation with a sample answer, sender labels, and timestamps" width="1000" height="625" loading="lazy"></picture>
            <div class="benefit-copy"><h3>Keep the project together</h3><p>Conversations, source notes, tasks, and the draft live in one project instead of six browser tabs.</p><p class="proof-line">Browser demo screenshot.</p></div>
          </article>
          <article class="card benefit-card">
            <picture><source media="(prefers-color-scheme: light)" srcset="${assetUrl('assets/images/demo-perspectives-light.jpg')}"><img class="benefit-shot" src="${assetUrl('assets/images/demo-perspectives.jpg')}" data-shot-dark="${assetUrl('assets/images/demo-perspectives.jpg')}" data-shot-light="${assetUrl('assets/images/demo-perspectives-light.jpg')}" alt="Prism AI Perspectives view building a brief from analytical, practical, and skeptical lenses" width="1000" height="625" loading="lazy"></picture>
            <div class="benefit-copy"><h3>Decide what to check next</h3><p>Perspectives assembles a brief from analytical, practical, and skeptical lenses so the gaps are visible before you write.</p><p class="proof-line">Browser demo screenshot.</p></div>
          </article>
          <article class="card benefit-card">
            <picture><source media="(prefers-color-scheme: light)" srcset="${assetUrl('assets/images/demo-library-light.jpg')}"><img class="benefit-shot" src="${assetUrl('assets/images/demo-library.jpg')}" data-shot-dark="${assetUrl('assets/images/demo-library.jpg')}" data-shot-light="${assetUrl('assets/images/demo-library-light.jpg')}" alt="Prism AI Library view with an editable Markdown draft and a download control" width="1000" height="625" loading="lazy"></picture>
            <div class="benefit-copy"><h3>Draft and export</h3><p>The Library editor autosaves your Markdown draft and downloads a clean copy. Prism Studio in the Windows app adds LaTeX and PDF compilation.</p><p class="proof-line">Browser demo screenshot.</p></div>
          </article>
          <article class="card benefit-card">
            <picture><source media="(prefers-color-scheme: light)" srcset="${assetUrl('assets/images/demo-privacy-light.jpg')}"><img class="benefit-shot" src="${assetUrl('assets/images/demo-privacy.jpg')}" data-shot-dark="${assetUrl('assets/images/demo-privacy.jpg')}" data-shot-light="${assetUrl('assets/images/demo-privacy-light.jpg')}" alt="Prism AI settings view showing the local Ollama connection and privacy controls" width="1000" height="625" loading="lazy"></picture>
            <div class="benefit-copy"><h3>Choose what leaves your machine</h3><p>Sample mode makes no network request. Live chat talks straight to the Ollama address you configure, with consent before any remote server.</p><p class="proof-line">Browser demo screenshot.</p></div>
          </article>
        </div>
        <p class="section-cta"><a class="download-link" href="browser-demo.html">Try the demo</a></p>
      </section>
      <section class="landing-section workflow-section" id="workflows" aria-labelledby="workflows-title">
        <div class="section-heading"><span class="eyebrow">Choose a workflow</span><h2 id="workflows-title">Start with the work in front of you.</h2></div>
        <div class="workflow-tabs" role="tablist" aria-label="Prism AI workflows">
          ${Object.entries(publicWorkflows).map(([id, workflow]) =>
            `<button type="button" id="workflow-tab-${id}" role="tab" data-workflow-tab="${id}" aria-controls="workflowPanel" aria-selected="${activeWorkflow === id}" tabindex="${activeWorkflow === id ? '0' : '-1'}">${esc(workflow.label)}</button>`
          ).join('')}
        </div>
        <section class="workflow-panel card" id="workflowPanel" role="tabpanel" tabindex="0" aria-labelledby="workflow-tab-${activeWorkflow}">
          ${renderWorkflowPanel(activeWorkflow)}
        </section>
        <p class="section-cta"><a class="download-link" href="browser-demo.html">Try the demo</a></p>
      </section>
      <section class="landing-section" id="how" aria-labelledby="steps-title">
        <div class="section-heading"><span class="eyebrow">How it works</span><h2 id="steps-title">Three steps from question to draft.</h2></div>
        <ol class="steps-list">
          <li><span>1</span><div><h3>Start a project with your question</h3><p>Give it a name and a one-line question. Sources, notes, tasks, and the draft stay attached to it.</p></div></li>
          <li><span>2</span><div><h3>Ask, then organize what you learn</h3><p>Chat against a local model, or build a Perspectives brief to see what to check next. Turn the gaps into tasks.</p></div></li>
          <li><span>3</span><div><h3>Draft, export, and keep going</h3><p>Write in the Library editor, download the Markdown, and reopen the project tomorrow. Prism Studio adds LaTeX and PDF in the Windows app.</p></div></li>
        </ol>
        <p class="section-cta"><a class="button-link" href="browser-demo.html">Try the live demo</a><a class="download-link download-primary" href="${esc(downloadUrl)}" target="_blank" rel="noopener noreferrer">Download for Windows</a></p>
      </section>
      <section class="landing-section privacy-section" id="privacy" aria-labelledby="privacy-title">
        <div class="section-heading"><span class="eyebrow">Privacy and safety</span><h2 id="privacy-title">Know exactly what leaves your machine.</h2></div>
        <div class="grid trust-grid">
          <article class="card"><h3>Sample mode stays here</h3><p>Every answer marked Sample response is a scripted string in this page. No model is called, no request is made, and no source is searched.</p></article>
          <article class="card"><h3>Live chat talks only to your server</h3><p>Prism has no backend of its own. A live request goes straight from your machine to the Ollama address you enter, which by default is the loopback address on your own computer. A remote server needs fresh confirmation and HTTPS.</p></article>
          <article class="card"><h3>The app is unsigned and closed-source</h3><p>The Windows installer is not code-signed, so SmartScreen may warn you. Published SHA-256 digests let you check the file before you run it.</p></article>
          <article class="card"><h3>Prism does not verify your sources</h3><p>Model output can be wrong, including citations. Treat drafts as a starting point and check important claims against the original source.</p></article>
        </div>
        <p class="trust-links"><a href="${esc(release.sumsUrl)}" target="_blank" rel="noopener noreferrer">Verify the SHA-256 checksum</a><a href="${esc(release.changelogUrl)}" target="_blank" rel="noopener noreferrer">Read the changelog</a><a href="${esc(release.securityUrl)}" target="_blank" rel="noopener noreferrer">Report a security issue</a><a href="security.html">Security and Privacy</a></p>
        <p class="section-cta"><a class="download-link download-primary" href="${esc(downloadUrl)}" target="_blank" rel="noopener noreferrer">Download for Windows</a><a class="button-link" href="browser-demo.html">Try the live demo</a></p>
      </section>
      <section class="landing-section" aria-labelledby="compare-title">
        <div class="section-heading"><span class="eyebrow">Choose a path</span><h2 id="compare-title">See what the demo includes.</h2></div>
        <div class="comparison-wrap">
          <table class="comparison-table">
            <thead><tr><th>Capability</th><th>Browser demo</th><th>Windows applications</th></tr></thead>
            <tbody>
              <tr><td>Projects and Markdown drafts</td><td>Yes, in local storage</td><td>Prism Chat and Prism Studio workflows</td></tr>
              <tr><td>AI assistance</td><td>Scripted examples or optional Ollama</td><td>Ollama or configured providers, depending on the app</td></tr>
              <tr><td>Web search or source retrieval</td><td>Not included</td><td>Supported sources in Prism Chat; check the source list</td></tr>
              <tr><td>LaTeX papers and PDF compilation</td><td>Not included</td><td>Prism Studio supports LaTeX and Tectonic PDF compilation</td></tr>
              <tr><td>System requirements</td><td>Compatible browser; no install</td><td>Windows PC; local model needs depend on hardware and model</td></tr>
              <tr><td>Installation</td><td>No install or account</td><td>Windows installer required</td></tr>
            </tbody>
          </table>
        </div>
        <p class="tiny">The installation guide does not yet list a specific Windows version or hardware minimum.</p>
        <div class="landing-actions"><a class="download-link" href="https://github.com/prismai-labs/Prism-Ai/releases/latest" target="_blank" rel="noopener noreferrer">Get the Windows app</a><a class="button-link" href="https://github.com/prismai-labs/Prism-Ai/blob/Main/docs/installation.md" target="_blank" rel="noopener noreferrer">Check installation details on GitHub</a></div>
      </section>
      <section class="landing-section" aria-labelledby="faq-title">
        <div class="section-heading"><span class="eyebrow">Questions</span><h2 id="faq-title">Common questions.</h2></div>
        <div class="faq-list">
          <details><summary>Does the browser demo use a live AI model?</summary><p>Only if you connect Ollama. Sample mode uses scripted examples and does not search the web or verify sources.</p></details>
          <details><summary>What is saved in my browser?</summary><p>Projects, drafts, tasks, conversations, theme choice, and demo connection settings may be saved locally. Use the settings page to export or clear them.</p></details>
          <details><summary>How does Ollama connect, and what is sent?</summary><p>Install Ollama and a model, allow this site origin in Ollama, restart Ollama, then connect from Settings. The server receives your prompt and up to 48,000 characters of recent conversation context; Documents and Create can also include up to 8,000 characters of the current draft. HTTP is allowed only for loopback. Remote HTTPS requires fresh confirmation, and Prism does not proxy the request through a backend.</p></details>
          <details><summary>Can I trust AI-generated claims?</summary><p>No. Review original sources and verify important claims, citations, and edits yourself.</p></details>
          <details><summary>Does the Windows app have a price?</summary><p>This page does not confirm a Windows app price. Check the current release information before installing. Cloud-provider charges depend on your provider and account.</p></details>
          <details><summary>Can I use it offline, and which platforms are supported?</summary><p>After the page has loaded, scripted examples and saved browser projects do not need to send prompts. The site is not packaged or guaranteed to work offline on a later visit. Live Ollama needs a running server and installed model. The packaged applications target Windows; this demo runs in a compatible browser and does not replace them.</p></details>
          <details><summary>What happens if I clear browser data?</summary><p>Saved demo projects and AI connection settings are removed. Export your projects before clearing browser storage.</p></details>
        </div>
        <p class="section-cta"><a class="download-link" href="browser-demo.html">Try the demo</a></p>
      </section>
      <section class="landing-close">
        <h2>Install it for Windows, or try the demo first.</h2>
        <p>v${esc(release.version)} · ${esc(sizeLabel)} · unsigned installer. The browser demo stays open in this tab, so you can compare before you download.</p>
        <div class="landing-actions"><a class="download-link download-primary" href="${esc(downloadUrl)}" target="_blank" rel="noopener noreferrer">Download for Windows</a><a class="button-link" href="browser-demo.html">Try the live demo</a><a class="button-link" href="https://github.com/prismai-labs/Prism-Ai" target="_blank" rel="noopener noreferrer">View on GitHub</a></div>
      </section>
      <footer class="public-footer">
        <a class="public-wordmark" href="#top">Prism <span>AI</span></a>
        <nav aria-label="Footer navigation"><a href="browser-demo.html">Browser demo</a><a href="#workflows">Workflows</a><a href="security.html">Security and Privacy</a><a href="https://github.com/prismai-labs/Prism-Ai/blob/Main/docs/README.md" target="_blank" rel="noopener noreferrer">Documentation</a><a href="https://github.com/prismai-labs/Prism-Ai/blob/Main/CHANGELOG.md" target="_blank" rel="noopener noreferrer">Changelog</a><a href="https://github.com/prismai-labs/Prism-Ai/blob/Main/project/ROADMAP.md" target="_blank" rel="noopener noreferrer">Roadmap</a><a href="https://github.com/prismai-labs/Prism-Ai/releases/latest" target="_blank" rel="noopener noreferrer">Windows releases</a></nav>
      </footer>
      <aside class="mobile-landing-cta" id="mobileLandingCta" aria-label="Browser demo action" ${mobileCtaDismissed ? 'hidden' : ''}>
        <a class="download-link" href="browser-demo.html">Try the demo</a>
        <button type="button" data-action="dismissMobileCta" aria-label="Dismiss demo action">×</button>
      </aside>`;
    } else if (screen === 'Chat') {
      const messageItems = project.messages.map((message, index) => {
        const isUser = message.role === 'You';
        const isLast = index === project.messages.length - 1;
        const thinking = !message.text && aiBusy && isLast;
        const stamp = typeof message.ts === 'string' && message.ts
          ? `<time class="stamp" datetime="${esc(message.ts)}">${esc(formatStamp(message.ts))}</time>`
          : '';
        const retry = isLast && message.role === 'Prism · connection issue'
          ? button('Retry response', 'retryChat', typeof navigator !== 'undefined' && navigator.onLine === false ? 'disabled' : '')
          : '';
        return `<article class="message ${isUser ? 'user' : 'assistant'}" data-message-index="${index}">${isUser ? '' : `<img class="msg-avatar" src="${esc(prismMarkSrc)}" alt="" width="28" height="28" aria-hidden="true">`}<div class="msg-main"><div class="msg-meta"><span class="who">${esc(message.role)}</span>${isSampleRole(message.role) ? '<span class="sample-badge">Sample response</span>' : ''}${stamp}<button type="button" class="msg-copy" data-action="copyMessage" data-index="${index}" aria-label="Copy message ${index + 1}">Copy</button></div><div class="body${thinking ? ' thinking' : ''}">${renderMessageText(thinking ? 'Thinking' : sampleTextFor(message, index))}</div>${retry}</div></article>`;
      }).join('');
      const emptyState = `<div class="page chat-empty"><img class="empty-mark" src="${esc(prismMarkSrc)}" alt="" width="56" height="56" aria-hidden="true"><h1>What are you working on?</h1><p>Ask a question, plan a research workflow, or work on your current draft. Connect Ollama in Settings for live model responses.</p><div class="example-prompts">${chatExamples.map((example) => `<button type="button" class="example-prompt" data-action="examplePrompt" data-prompt="${esc(example.prompt)}">${esc(example.label)}</button>`).join('')}</div></div>`;
      const showAppOffer = appOfferMoment && !sampleReveal && !getAppDismissed();
      const appOffer = showAppOffer ? `<aside class="app-offer" aria-label="Get the Windows app" role="region" data-app-offer="true">
        <img class="app-offer-mark" src="${esc(prismMarkSrc)}" alt="" width="44" height="37" aria-hidden="true">
        <div class="app-offer-copy"><strong>Want the full workspace?</strong><p>The Windows app adds Prism Studio with LaTeX and PDF compilation. Sample responses in this browser stay scripted.</p></div>
        <a class="download-link" href="${esc(downloadUrl)}" target="_blank" rel="noopener noreferrer">Download for Windows</a>
        <button type="button" class="app-offer-dismiss" data-action="dismissAppOffer" aria-label="Dismiss the app offer">×</button>
      </aside>` : '';
      html = `<div class="messages" id="messageLog" role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversation" tabindex="0">${project.messages.length ? messageItems : emptyState}</div>${appOffer}<button type="button" class="jump-latest" id="jumpLatest" data-action="jumpLatest" hidden>Jump to latest message</button>`;
    } else if (screen === 'Perspectives') {
      html = renderPerspectiveView();
    } else if (screen === 'Projects') {
      html = `<h1>Projects</h1><p>Create projects and switch between their conversations, tasks, sample source cards, and drafts.</p><div class="toolbar">${button('New project', 'newProject', 'class="primary"')}${button('Rename this project', 'renameProject')}${button('Delete this project', 'deleteProject')}</div><div class="grid projects-grid">${state.projects.map((item, index) => `<article class="card"><h2>${esc(item.name)}</h2><p>${item.messages.length} messages · ${item.tasks.length} tasks · ${wordCount(item.draft)} draft words</p><button data-project="${index}">${index === state.active ? 'Current project' : 'Open project'}</button></article>`).join('')}</div>`;
    } else if (screen === 'Library') {
      html = `<h1>Draft library</h1><p>${esc(project.name)} · Markdown is editable and auto-saved in this browser.</p><div class="toolbar">${button('Download Markdown', 'exportDraft', 'class="primary"')}${button('Download conversation', 'exportChat')}</div><label class="field" for="draftEditor">Working draft</label><textarea id="draftEditor" name="draft" class="editor" maxlength="20000" spellcheck="true">${esc(project.draft)}</textarea><p class="tiny" id="draftWordCount">${wordCount(project.draft)} words · Changes remain on this device.</p>`;
    } else {
      const modelOptions = aiModels.length
        ? aiModels.map((name) => `<option value="${esc(name)}" ${name === aiConfig.model ? 'selected' : ''}>${esc(name)}</option>`).join('')
        : `<option value="${esc(aiConfig.model)}">${aiConfig.model ? `Saved model: ${esc(aiConfig.model)} (reconnect to verify)` : 'Connect to discover installed models'}</option>`;
      const recoveryNotice = recoveryRequired
        ? `<div class=\"notice\" role=\"alert\"><strong>Saved data recovery required.</strong> Prism paused automatic saving to protect the original data. ${recoveryBackup !== null ? button('Download preserved recovery backup', 'exportRecovery') : 'The browser did not allow Prism to read a raw backup.'} ${button('Replace with a fresh sample', 'restoreSample')}</div>`
        : '';
      const retryControl = aiConnection.status === 'error'
        ? button('Retry connection', 'retryAI', typeof navigator !== 'undefined' && navigator.onLine === false ? 'disabled' : '')
        : '';
      const connectionSkeleton = `<div class="loading-skeleton${aiConnection.status === 'connecting' ? ' active' : ''}" aria-hidden="true"><span></span><span></span></div>`;
      html = `<h1>Settings</h1><p>Connect a local Ollama model or a trusted remote HTTPS endpoint, manage your workspace, and control how Prism stores your work.</p>${recoveryNotice}
        <section class="card ai-connect-card">
          <div class="ai-card-top"><div><div class="hero-kicker">OPTIONAL LOCAL OR REMOTE AI</div><h2>Connect your own model</h2></div><span id="settingsAIStatus" class="status-chip ${aiConnection.status}">${aiConnection.status === 'connected' ? 'Connected' : aiConnection.status === 'connecting' ? 'Connecting' : aiConnection.status === 'error' ? 'Needs attention' : 'Not connected'}</span></div>
          <p>Prism connects directly to the Ollama address you enter. Local loopback connections stay on this computer. Remote connections require HTTPS and a fresh confirmation each time you reconnect. This browser page does not need a cloud API key.</p>
          <label class="field" for="ollamaUrl">Ollama server address<input id="ollamaUrl" name="ollamaUrl" type="url" spellcheck="false" autocomplete="url" value="${esc(aiConfig.url)}" placeholder="http://localhost:11434"></label>
          <label class="field" for="ollamaModel">Installed model<select id="ollamaModel" name="ollamaModel" ${aiModels.length ? '' : 'disabled'}>${modelOptions}</select></label>
          <div class="toolbar">${button('Connect and find models', 'connectAI', 'class="primary"')}${button('Disconnect', 'disconnectAI', aiConfig.enabled ? '' : 'disabled')}${retryControl}</div>
          ${connectionSkeleton}<p id="aiConnectionMessage" class="connection-note ${aiConnection.status}" role="status">${esc(aiConnection.message)}</p>
          <details class="setup-details"><summary>How to connect Ollama on Windows</summary>
            <ol><li>Install and open <a href="https://ollama.com/download/windows" target="_blank" rel="noopener noreferrer">Ollama for Windows</a>.</li><li>Make sure at least one model is installed. You can run <code>ollama list</code> in PowerShell to check.</li><li>Allow this website to contact your local Ollama server. In PowerShell, run <code>setx OLLAMA_ORIGINS "https://prismai-labs.github.io"</code>.</li><li>Quit Ollama from its system-tray icon, then open it again so the new setting takes effect.</li><li>Return here and select <strong>Connect and find models</strong>. Choose an installed model from the list.</li></ol>
            <p class="tiny">The hosted browser preview requires the website origin to be allowed by Ollama. For other hosting URLs, replace the origin in the command with the exact URL shown in your browser.</p>
          </details>
        </section>
        <section class="card settings-data-card"><h2>Data and privacy</h2><p id="settingsPrivacyStatus"></p><div class="toolbar">${button('Export projects (JSON)', 'exportJSON')}${button(importBusy ? 'Importing project…' : 'Import projects (JSON)', 'importJSON', importBusy ? 'disabled' : '')}</div><p class="tiny">The export contains project messages, tasks, sources, and drafts. It does not include AI server settings. Never place passwords, API keys, or private credentials in project files.</p></section>
        <section class="card settings-data-card"><h2>Appearance and reset</h2><div class="toolbar">${button('Dark theme', 'dark')}${button('Light theme', 'light')}${button('Restore sample project', 'restoreSample')}${button('Clear all data', 'clearData', 'class="danger"')}</div><p class="tiny">Clearing all data removes saved projects and AI connection settings from this browser. This cannot be undone.</p></section>`;
    }
    $('view').innerHTML = screen === 'Chat' ? html : `<div class="page container">${html}</div>`;
    $('view').setAttribute('role', 'region');
    $('view').setAttribute('aria-label', screen === 'Chat' ? 'Conversation' : `${screen} workspace`);
    $('view').setAttribute('aria-live', 'off');
    let mobileDock = $('mobileCtaDock');
    if (!mobileDock && document.createElement && document.body) {
      mobileDock = document.createElement('div');
      mobileDock.id = 'mobileCtaDock';
      mobileDock.className = 'mobile-cta-dock';
      const dialog = $('dialog');
      if (dialog && document.body.insertBefore) document.body.insertBefore(mobileDock, dialog);
      else if (document.body.append) document.body.append(mobileDock);
    }
    const mobileCta = $('mobileLandingCta');
    if (mobileDock) {
      mobileDock.className = 'mobile-cta-dock';
      if (mobileCta && mobileDock.replaceChildren) mobileDock.replaceChildren(mobileCta);
      mobileDock.hidden = screen !== 'Home' || mobileCtaDismissed;
    }
    $('modes').innerHTML = ['Ask', 'Research', 'Documents', 'Create'].map((name) =>
      `<button data-mode="${name}" class="${mode === name ? 'active' : ''}" aria-pressed="${mode === name}">${name}</button>`
    ).join('');
    renderPanel();
    updateThemeToggle();
    updateAIChrome();
    if (screen === 'Chat') {
      if (current().messages.length !== lastChatMessageCount) {
        chatStickToBottom = true;
        lastChatMessageCount = current().messages.length;
      }
      scrollChatToLatest(false);
    } else {
      lastChatMessageCount = -1;
    }
  }

  function buildPerspectiveBrief(question, selected) {
    const lenses = selected.map((name) => ({ name, ...perspectiveLenses[name] }));
    const markdown = [
      '# Prism perspective brief',
      '',
      `**Question or decision:** ${question}`,
      '',
      '> This is a locally assembled review framework from the browser demo. It is not an AI-generated answer or research.',
      '',
      ...lenses.flatMap((lens) => [
        `## ${lens.name}`,
        lens.purpose,
        '',
        ...lens.prompts.map((prompt) => `- ${prompt}`),
        ''
      ]),
      '## Synthesis checklist',
      '',
      '- Where do the selected lenses agree, and where do they surface different priorities?',
      '- Which assumptions explain the differences?',
      '- Which factual claims need to be checked against original sources?',
      '- What is the smallest practical next step, and what evidence would change the decision?'
    ].join('\n');
    return { projectId: current().id, question, lenses, markdown };
  }

  function renderPerspectiveView() {
    const options = Object.entries(perspectiveLenses).map(([name, lens]) => `
      <label class="card perspective-option">
        <input type="checkbox" data-perspective="${esc(name)}" ${selectedPerspectives.includes(name) ? 'checked' : ''}>
        <span><strong>${esc(name)}</strong><span class="tiny">${esc(lens.purpose)}</span></span>
      </label>
    `).join('');

    let output = `<div id="perspectiveOutput" class="notice" aria-live="polite">Build a brief to see how different lenses can examine the same question. Choose at least two perspectives.</div>`;
    if (perspectiveResult) {
      const belongsToProject = perspectiveResult.projectId === current().id;
      const resultCards = perspectiveResult.lenses.map((lens) => `
        <article class="card">
          <h3>${esc(lens.name)}</h3>
          <p>${esc(lens.purpose)}</p>
          <ul>${lens.prompts.map((prompt) => `<li>${esc(prompt)}</li>`).join('')}</ul>
        </article>
      `).join('');
      output = `
        <section id="perspectiveOutput" class="perspective-output" aria-live="polite" aria-atomic="true">
          <span class="eyebrow">Structured review brief</span>
          <h2>${esc(perspectiveResult.question)}</h2>
          <div class="grid">${resultCards}</div>
          <div class="notice">
            <strong>Synthesis checklist</strong>
            <ul>
              <li>Where do the selected lenses agree, and where do they surface different priorities?</li>
              <li>Which assumptions explain the differences?</li>
              <li>Which factual claims need to be checked against original sources?</li>
              <li>What is the smallest practical next step, and what evidence would change the decision?</li>
            </ul>
            <p class="tiny">Compare the reasoning, not the number of perspectives. These cards are structured prompts, not independent model outputs or verified findings.</p>
          </div>
          <div class="toolbar">
            ${button('Download Markdown brief', 'downloadPerspective')}
            ${belongsToProject
              ? button(perspectiveSaved ? 'Saved to project draft' : 'Save to project draft', 'savePerspective', perspectiveSaved ? 'disabled' : '')
              : '<span class="tiny">This brief belongs to a different project. Rebuild it before saving to the current project.</span>'}
          </div>
        </section>`;
    }

    return `
      <h1>Look at the same question from different angles.</h1>
      <p>Choose the perspectives that matter, then build a review brief you can use to challenge assumptions and plan your next step.</p>
      <div class="notice">Browser demo only: this tool assembles a structured checklist locally. It does not call an AI model, search the web, produce factual conclusions, or verify sources. Perspectives are reasoning lenses, not separate AI agents.</div>
      <form id="perspectiveForm" class="card">
        <label class="field" for="perspectiveQuestion">Question or decision
          <textarea id="perspectiveQuestion" name="question" rows="3" maxlength="1200" required>${esc(perspectiveQuestion)}</textarea>
        </label>
        <div class="toolbar">
          <span class="tiny">Choose at least two perspectives</span>
          <button type="button" data-action="perspectiveExample">Load sample question</button>
        </div>
        <div class="grid">${options}</div>
        <button class="primary" type="submit">Build perspective brief</button>
      </form>
      ${output}`;
  }

  function reply(text) {
    const lower = String(text).toLowerCase();
    const topic = String(text).trim().replace(/\s+/g, ' ').slice(0, 120) || 'your question';
    if (mode === 'Research' || /research|source|evidence|study|paper/.test(lower)) {
      return `## Sample research plan (no live search)\n\n**Topic:** ${topic}\n\n1. **Define the question** ? narrow who/where/when so the answer is testable.\n2. **Collect sources you can inspect** ? prioritize primary or reputable sources and record date, method, and scope.\n3. **Extract evidence** ? note what each source supports, what it does *not* support, and any limitations.\n4. **Compare and verify** ? check key claims against the original source before using them.\n\n> This is a scripted demo response. Prism did not search the web or verify citations. Connect Ollama in Settings for live model help.`;
    }
    if (mode === 'Documents' || /document|pdf|upload|file/.test(lower)) {
      return `## Sample document workflow (no file read)\n\nI can help you work with text you provide, but this browser demo cannot upload or read files.\n\n- Paste the relevant excerpt into **Library ? Draft** (or into chat).\n- Tell me what you need: a summary, questions, a revision, or an outline.\n- I?ll keep claims tied to the text you shared and flag anything that needs checking.\n\n*Tip:* For real document workflows, use the Windows app or connect a local model in Settings.`;
    }
    if (mode === 'Create' || /outline|draft|plan|write|essay|report/.test(lower)) {
      return `## Sample draft outline\n\n**Working title:** ${topic}\n\n1. **Context** ? what problem this addresses and why it matters.\n2. **Key points** ? the 2?4 points you can support with evidence you?ve checked.\n3. **Evidence to verify** ? list claims that still need a source.\n4. **Limitations / counterpoints** ? what could be wrong or missing.\n5. **Next step** ? the smallest action that moves the draft forward.\n\n\`Note:\` This is a fixed example (no AI, no web search). Edit it in Library and replace placeholders with your own sources.`;
    }
    return `## Sample response\n\nYou asked: **${topic}**\n\nHere?s a practical way to move forward:\n- Clarify the outcome you want (a decision, a draft, or a plan).\n- List what you already know vs. what needs evidence.\n- Draft the next small step and verify important claims against original sources.\n\n*This is a scripted demo reply ? no AI model was called and no sources were searched.* Try **Research** mode for a planning template, or connect Ollama in Settings for live responses.`;
  }

  function showDialog(title, body) {
    dialogReturnFocus = document.activeElement;
    $('dialogTitle').textContent = title;
    $('dialogBody').innerHTML = body;
    $('dialog').showModal();
  }

  $('dialog').addEventListener('close', () => {
    if (dialogReturnFocus && dialogReturnFocus.isConnected) dialogReturnFocus.focus();
    dialogReturnFocus = null;
  });

  function searchProjects(query = '') {
    const matches = state.projects
      .map((project, index) => ({ project, index }))
      .filter(({ project }) => project.name.toLowerCase().includes(query.trim().toLowerCase()));
    const results = matches.length
      ? matches.map(({ project, index }) => `<button data-project="${index}">${esc(project.name)}</button>`).join('')
      : '<p>No matching projects.</p>';
    const container = $('projectSearchResults');
    if (container) container.innerHTML = results;
  }

  function projectForm(rename = false) {
    showDialog(rename ? 'Rename project' : 'Create project', `<form id="projectForm"><label class="field">Project name<input id="projectName" name="projectName" autocomplete="off" maxlength="100" required value="${rename ? esc(current().name) : ''}"></label><button class="primary">${rename ? 'Save name' : 'Create project'}</button></form>`);
    $('projectName').focus();
    $('projectForm').onsubmit = (event) => {
      event.preventDefault();
      const name = $('projectName').value.trim();
      if (!name) return toast('Enter a project name before saving.');
      const previousName = rename ? current().name : '';
      const previousActive = state.active;
      if (rename) current().name = name;
      else {
        if (state.projects.length >= 20) return toast('This workspace already has 20 projects. Delete one before creating another.');
        state.projects.push(blankProject(name)); state.active = state.projects.length - 1;
      }
      if (!save()) {
        if (rename) current().name = previousName;
        else { state.projects.pop(); state.active = previousActive; }
        return;
      }
      $('dialog').close(); render(); toast('Project saved in this browser.');
    };
  }

  function exportProject() {
    const data = JSON.stringify(state, null, 2);
    if (new Blob([data]).size > maxFileSize) return toast('This project export exceeds the 1 MB limit.');
    download('prism-demo.json', data, 'application/json');
    toast('Project data exported. No credentials are included.');
  }

  async function importProject(file) {
    if (!file) return;
    if (file.size > maxFileSize) throw new Error('Choose a JSON file smaller than 1 MB.');
    const imported = normalize(JSON.parse(await file.text()));
    const previous = state;
    state = imported;
    if (!save(recoveryRequired)) {
      state = previous;
      throw new Error('The imported data could not be saved in this browser.');
    }
    setTheme(state.theme); render(); toast('Project data imported into this browser.');
  }

  async function shareDemo() {
    const shareData = {
      title: 'Prism AI browser demo',
      text: 'Explore Prism AI’s interactive research and writing demo. No install or account needed.',
      url: `${location.origin}${location.pathname}`
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareData.url);
      toast('Demo link copied. Share it with someone who might find Prism useful.');
    } catch (error) {
      showDialog('Share the Prism demo', `<p>Copy this link to share the interactive demo:</p><label class="field">Demo link<input type="url" readonly value="${esc(shareData.url)}"></label>`);
      $('dialogBody').querySelector('input').focus();
      $('dialogBody').querySelector('input').select();
    }
  }

  function sampleConversation() {
    const sampleId = 'guided-research-journey';
    let index = state.projects.findIndex((item) => item.id === sampleId);
    if (index < 0) {
      if (state.projects.length >= 20) {
        return toast('This workspace already has 20 projects. Delete one before loading the guided sample.');
      }
      const project = blankProject('Research journey: Urban tree canopy');
      project.id = sampleId;
      project.messages = [
        { role: 'You', text: 'I want to explore how a city could decide which neighborhoods should receive more street trees. Help me turn that into a focused research question.' },
        { role: 'Prism · scripted example', text: 'A useful starting question is: “How can a city prioritize street-tree investment across neighborhoods using canopy coverage, heat exposure, pedestrian needs, and maintenance capacity?”\n\nThis is a planning example, not a factual conclusion. Before treating any factor as decisive, define how it will be measured and find evidence from sources you review yourself.' },
        { role: 'You', text: 'What should I collect before comparing neighborhoods?' },
        { role: 'Prism · scripted example', text: 'Build an evidence table with one row per neighborhood and columns for: canopy coverage, summer heat indicators, population affected, sidewalk or transit access, existing tree condition, available planting space, and maintenance constraints.\n\nRecord the source, date, geographic scale, method, and limitations for every measure. Do not combine datasets until their boundaries and time periods are comparable.' },
        { role: 'You', text: 'Help me avoid making the research biased or oversimplified.' },
        { role: 'Prism · scripted example', text: 'Use a transparent scoring method and publish the individual measures alongside any combined score. Check whether averages hide differences within neighborhoods, include residents’ lived experience, and test how rankings change when weights change. Look for missing data and explain who may be left out.\n\nNo sources were searched or verified in this sample.' },
        { role: 'You', text: 'What should I do next in Prism?' },
        { role: 'Prism · scripted example', text: 'Your sample project now includes a working outline, editable tasks, and example source notes. Open the Tasks panel to track the research, switch to Perspectives to build a structured review brief, then open Library to revise or export the Markdown draft.\n\nThe source cards are fictional placeholders, not citations or search results. Replace them with real material you have checked.' }
      ];
      project.draft = `# Prioritizing street-tree investment across neighborhoods\n\n> Working outline for a fictional product demo. No research was retrieved, and no claims or sources have been verified.\n\n## Research question\nHow can a city prioritize street-tree investment across neighborhoods using canopy coverage, heat exposure, pedestrian needs, and maintenance capacity?\n\n## Purpose and scope\nDefine the city boundary, neighborhood units, population of interest, and decision the research is intended to inform. Explain why these units are appropriate and note where boundaries may hide differences within a neighborhood.\n\n## Evidence to collect\n- Tree canopy coverage and measurement date\n- Heat exposure indicators and their geographic resolution\n- Population and pedestrian activity measures relevant to the decision\n- Existing tree condition, planting space, and maintenance capacity\n- Community priorities and lived experience gathered through an appropriate process\n\n## Comparison approach\nCreate a transparent evidence table before combining measures. Document each source, date, method, scale, missing values, and limitations. If a composite score is used, publish its components and explain the weighting choices. Test whether reasonable changes to those weights change the outcome.\n\n## Risks and limitations\nAvoid treating neighborhood averages as uniform experiences. Check for incomplete or outdated data, incompatible geographic boundaries, selection bias, and measures that could disadvantage communities with less available data. Do not interpret correlation as causation.\n\n## Next steps\n1. Define the study area and comparison units.\n2. Find and verify suitable original datasets and documents.\n3. Record source metadata and limitations.\n4. Compare individual indicators before creating any combined ranking.\n5. Review the approach with affected communities and revise the analysis.\n\n## Source log\nReplace the fictional example cards in the project panel with sources you have personally reviewed. Add complete citations only after checking the original material.`;
      project.tasks = [
        { id: 'journey-task-1', text: 'Define the study area and neighborhood units', done: false },
        { id: 'journey-task-2', text: 'Find and verify original canopy and heat datasets', done: false },
        { id: 'journey-task-3', text: 'Record source dates, methods, and limitations', done: false },
        { id: 'journey-task-4', text: 'Compare individual measures before scoring', done: false },
        { id: 'journey-task-5', text: 'Review assumptions with affected communities', done: false }
      ];
      project.sources = [
        { title: 'Example dataset placeholder: tree canopy', detail: 'Fictional placeholder only. Add the real publisher, dataset title, geographic coverage, measurement date, and original URL after independent verification.' },
        { title: 'Example dataset placeholder: heat exposure', detail: 'Fictional placeholder only. Check the indicator definition, collection period, spatial resolution, and known gaps before comparing it with other data.' },
        { title: 'Example research note: community priorities', detail: 'Illustrative note only. Document how participants were selected, what questions were asked, and whose experiences may be missing.' }
      ];
      state.projects.push(project);
      index = state.projects.length - 1;
    }
    state.active = index;
    if (!save()) return;
    mode = 'Ask';
    perspectiveQuestion = 'How should a city decide where to add more street trees?';
    selectedPerspectives = ['Analytical', 'Creative', 'Practical', 'Skeptical'];
    perspectiveResult = null;
    perspectiveSaved = false;
    panelTab = 'Tasks';
    screen = 'Chat';
    const panel = $('panel');
    if (panel) {
      panel.classList.remove('collapsed');
      if (typeof innerWidth === 'number' && innerWidth <= 1150) panel.classList.remove('open');
    }
    render();
    toast('Guided research project loaded. Explore the tasks, example notes, Perspectives, and draft.');
  }

  // Guided path: one prompt, one streamed sample answer, and the tasks it
  // produces. All content is scripted and labelled, so nothing is claimed.
  async function runWowPath() {
    const starterId = 'urban-tree-cover';
    let index = state.projects.findIndex((project) => project.id === starterId);
    if (index < 0) {
      if (state.projects.length >= 20) return toast('This workspace already has 20 projects. Delete one before running the guided sample.');
      state.projects.push(starter());
      index = state.projects.length - 1;
    }
    state.active = index;
    if (!save()) return;
    mode = 'Ask';
    panelTab = 'Tasks';
    screen = 'Chat';
    const panel = $('panel');
    if (panel) {
      panel.classList.remove('collapsed');
      if (typeof innerWidth === 'number' && innerWidth <= 1150) panel.classList.remove('open');
    }
    render();
    const project = current();
    const example = chatExamples.find((item) => item.label === 'Outline my paper');
    if (!example) return;
    if (project.messages.some((message) => message.role === 'You' && message.text === example.prompt)) {
      toast('This project already has the guided outline. Continue the conversation, or open the Tasks panel to see the steps.');
      return;
    }
    project.messages.push({ role: 'You', text: example.prompt, ts: new Date().toISOString() });
    project.messages.push({
      role: 'Prism · sample response',
      text: example.reply,
      ts: new Date().toISOString()
    });
    save();
    await revealSampleAnswer(project.messages.length - 1, example.reply);
    const added = ['Draft section 1: introduction and scope', 'Match each finding to a verified source', 'Write the limitations section before the conclusion']
      .filter((text) => !current().tasks.some((task) => task.text === text));
    added.forEach((text, position) => {
      current().tasks.push({ id: `wow-task-${Date.now()}-${position}`, text, done: false });
    });
    save();
    render();
    toast(added.length
      ? `Sample outline sent and ${added.length} tasks added from it. ${typeof innerWidth === 'number' && innerWidth <= 1150 ? 'Open the project panel to see them.' : 'The Tasks panel is open on the right.'}`
      : `Sample outline sent. ${typeof innerWidth === 'number' && innerWidth <= 1150 ? 'Open the project panel to see the tasks.' : 'The Tasks panel is open on the right.'}`);
  }

  function handleAction(action) {
    const project = current();
    if (action === 'perspectives') { screen = 'Perspectives'; render(); }
    else if (action === 'perspectiveExample') {
      perspectiveQuestion = 'How should a city decide where to add more street trees?';
      perspectiveResult = null;
      perspectiveSaved = false;
      screen = 'Perspectives';
      render();
    }
    else if (action === 'savePerspective') {
      if (!perspectiveResult) return;
      if (perspectiveResult.projectId !== current().id) return toast('Switch to the project used to create this brief, or build a new one.');
      if (perspectiveSaved) return toast('This brief is already saved to the project draft.');
      const previousDraft = current().draft;
      const existingDraft = previousDraft.trim();
      const nextDraft = existingDraft ? `${existingDraft}\n\n---\n\n${perspectiveResult.markdown}` : perspectiveResult.markdown;
      if (nextDraft.length > 20000) {
        return toast('This brief would exceed the 20,000-character project draft limit. Download the brief or shorten the existing draft before saving.');
      }
      current().draft = nextDraft;
      if (!save()) {
        current().draft = previousDraft;
        return;
      }
      perspectiveSaved = true;
      screen = 'Library';
      render();
      toast('Perspective brief added to this project draft.');
    }
    else if (action === 'downloadPerspective') {
      if (perspectiveResult) download('prism-perspective-brief.md', perspectiveResult.markdown, 'text/markdown;charset=utf-8');
    }
    else if (action === 'openAISettings') { screen = 'Settings'; render(); }
    else if (action === 'openChat') { screen = 'Chat'; render(); $('input').focus(); }
    else if (action === 'connectAI') connectAI(false);
    else if (action === 'retryAI') connectAI(false);
    else if (action === 'retryChat') retryLastResponse();
    else if (action === 'toggleTheme') { setTheme(state.theme === 'dark' ? 'light' : 'dark'); save(); }
    else if (action === 'disconnectAI') disconnectAI();
    else if (action === 'cancelAI' && aiAbortController) { aiStopRequested = true; aiAbortController.abort(); }
    else if (action === 'newProject') projectForm();
    else if (action === 'newchat') {
      if (project.messages.length && !confirm('Start a new chat and remove this project’s current conversation?')) return;
      project.messages = []; save(); screen = 'Chat'; render();
    }     else if (action === 'search') {
      showDialog('Search projects', '<label class="field" for="projectSearch">Project name<input id="projectSearch" name="projectSearch" type="search" autocomplete="off"></label><div id="projectSearchResults" class="results"></div>');
      searchProjects();
      $('projectSearch').focus();
    }
    else if (action === 'privacy') {
      showDialog('Browser workspace privacy', aiConnection.status === 'connected'
        ? `Projects and drafts are saved in this browser. When you use live chat, your prompt and recent conversation context are sent to your ${!isLoopbackHost(new URL(aiConfig.url).hostname) ? 'remote' : 'local'} Ollama server at ${aiConfig.url}. Prism does not proxy those prompts through a Prism backend. No API key is stored by this page. This browser preview does not perform web search or verify citations.`
        : 'Projects and drafts are saved in this browser. No prompts are sent anywhere until you connect a model. If you connect Ollama, your prompt and recent conversation context are sent directly to the configured Ollama server. No API key is stored by this page.');
    }
    else if (action === 'share') shareDemo();
    else if (action === 'renameProject') projectForm(true);
    else if (action === 'deleteProject') {
      if (state.projects.length === 1) return toast('Keep at least one project. Clear all data in Settings to start blank.');
      if (!confirm(`Delete “${project.name}” from this browser?`)) return;
      const previous = JSON.parse(JSON.stringify(state));
      state.projects.splice(state.active, 1); state.active = Math.max(0, state.active - 1);
      if (!save()) { state = previous; return; }
      render();
      toast('Project deleted from this browser.', {
        label: 'Undo',
        run() {
          const currentState = state;
          state = previous;
          if (!save()) { state = currentState; return; }
          render();
          toast('Project restored.');
        }
      });
    } else if (action === 'sample') sampleConversation();
    else if (action === 'wow') runWowPath();
    else if (action === 'createDraft') {
      mode = 'Create'; project.draft = 'Research outline\n\n1. Question\n2. Context\n3. Evidence to verify\n4. Limitations\n5. Next steps'; save(); screen = 'Library'; render();
    } else if (action === 'draft') { screen = 'Library'; render(); }
    else if (action === 'exportDraft') download('prism-draft.md', project.draft, 'text/markdown;charset=utf-8');
    else if (action === 'exportChat') download('prism-conversation.md', project.messages.map((message) => `## ${message.role}\n\n${message.text}`).join('\n\n'), 'text/markdown;charset=utf-8');
    else if (action === 'exportJSON') exportProject();
    else if (action === 'exportRecovery') {
      if (recoveryBackup === null) return toast('No preserved recovery backup is available.');
      download('prism-recovery-backup.json', recoveryBackup, 'application/json');
      toast('Preserved raw recovery backup downloaded. Keep it before replacing saved data.');
    }
    else if (action === 'importJSON' && !importBusy) $('jsonFile').click();
    else if (action === 'restoreSample') {
      if (!confirm('Replace saved demo data with the fictional starter sample? Download the preserved recovery backup first if you need the unreadable original data.')) return;
      const previous = state;
      state = fresh();
      if (!save(true)) { state = previous; return; }
      setTheme(state.theme); render(); toast('Fictional sample restored.');
    } else if (action === 'clearData') {
      if (!confirm('Clear all Prism demo data from this browser and start blank? This cannot be undone.')) return;
      try {
        localStorage.removeItem(aiStorageKey);
        localStorage.removeItem(storageKey);
      } catch { return toast('Browser storage could not be cleared. Check your browser settings.'); }
      if (aiAbortController) { aiStopRequested = true; aiAbortController.abort(); }
      recoveryBackup = null;
      recoveryRequired = false;
      aiConfig = { url: defaultOllamaUrl, model: '', enabled: false };
      aiModels = [];
      aiConnection = { status: 'disconnected', message: 'Connect to Ollama to use a real model.' };
      state = { ...fresh(), projects: [blankProject('My project')] };
      if (!save()) { setTheme(state.theme); render(); return; }
      screen = 'Home'; render(); toast('Demo data and saved AI connection settings cleared.');
    } else if (action === 'dark' || action === 'light') { setTheme(action); save(); }
    else if (action === 'close') $('dialog').close();
    else if (action === 'publicMenu') setPublicMenu(!publicMenuOpen);
    else if (action === 'menu') setMobileMenu(!$('sidebar').classList.contains('open'));
    else if (action === 'closeMenu') setMobileMenu(false);
    else if (action === 'dismissMobileCta') {
      mobileCtaDismissed = true;
      const cta = $('mobileLandingCta');
      if (cta) cta.hidden = true;
      const dock = $('mobileCtaDock');
      if (dock) dock.hidden = true;
      const demoLink = document.querySelector('.hero-copy .landing-actions a[href="browser-demo.html"]');
      if (demoLink && document.activeElement === cta?.querySelector('button')) demoLink.focus();
    }
    else if (action === 'panel') $('panel').classList.toggle(innerWidth <= 1150 ? 'open' : 'collapsed');
  }

  document.addEventListener('click', (event) => {
    const clickedLink = event.target.closest('a');
    if (clickedLink) {
      if (clickedLink.closest('.public-nav-links') && publicMenuOpen) setPublicMenu(false);
      if (screen === 'Home') focusLandingAnchor(clickedLink);
    }
    const workflowTab = event.target.closest('[data-workflow-tab]');
    if (workflowTab && workflowTab.dataset && workflowTab.dataset.workflowTab) {
      selectWorkflow(workflowTab.dataset.workflowTab);
      return;
    }
    const target = event.target.closest('button');
    if (!target) return;
    const sidebar = $('sidebar');
    const closingDrawer = sidebar.classList.contains('open') &&
      typeof sidebar.contains === 'function' && sidebar.contains(target);
    if (closingDrawer && target.dataset.action !== 'menu') setMobileMenu(false);
    if (target.dataset.action === 'copyCode') {
      const code = target.closest('.code-block')?.querySelector('code');
      if (!code) return;
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        return toast('Clipboard access is unavailable. Select the code and copy it manually.');
      }
      navigator.clipboard.writeText(code.textContent)
        .then(() => toast('Code copied to clipboard.'))
        .catch(() => toast('Clipboard access failed. Select the code and copy it manually.'));
      return;
    }
    if (target.dataset.action === 'copyMessage') {
      const index = Number(target.dataset.index);
      const project = state.projects[state.active];
      const message = project && project.messages[index];
      if (!message) return;
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        return toast('Clipboard access is unavailable. Select the message text and copy it manually.');
      }
      navigator.clipboard.writeText(message.text)
        .then(() => toast('Message copied to clipboard.'))
        .catch(() => toast('Clipboard access failed. Select the message text and copy it manually.'));
      return;
    }
    if (target.dataset.action === 'jumpLatest') {
      chatStickToBottom = true;
      scrollChatToLatest(true);
      ($('messageLog') || $('input')).focus();
      return;
    }
    if (target.dataset.view) {
      screen = target.dataset.view === 'My Prism' ? 'Home' : target.dataset.view;
      render();
      if (closingDrawer) $('view').focus();
    }
    else if (target.dataset.project !== undefined) {
      state.active = Number(target.dataset.project); screen = 'Projects'; save();
      if ($('dialog').open) $('dialog').close();
      render();
    }
    else if (target.dataset.tab) { panelTab = target.dataset.tab; renderPanel(); }
    else if (target.dataset.mode) {
      mode = target.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach((item) => {
        item.classList.toggle('active', item === target);
        item.setAttribute('aria-pressed', String(item === target));
      });
    }
    else if (target.dataset.task !== undefined) {
      current().tasks[Number(target.dataset.task)].done = !current().tasks[Number(target.dataset.task)].done;
      save(); renderPanel();
    } else if (target.dataset.action === 'removeTask') {
      current().tasks.splice(Number(target.dataset.index), 1); save(); renderPanel();
    } else if (target.dataset.action === 'dismissAppOffer') {
      dismissGetApp();
      render();
      if ($('input')) $('input').focus();
      toast('App offer dismissed.');
    } else if (target.dataset.action === 'examplePrompt') {
      const prompt = target.dataset.prompt || '';
      if (!prompt) return;
      $('input').value = prompt;
      autoGrowInput();
      $('composer').requestSubmit();
    }     else if (target.dataset.action) handleAction(target.dataset.action === 'newproject' ? 'newProject' : target.dataset.action);
  });

  document.addEventListener('submit', (event) => {
    if (event.target.id === 'perspectiveForm') {
      event.preventDefault();
      const question = $('perspectiveQuestion').value.trim();
      if (!question) return toast('Enter a question or decision first.');
      const selected = Array.from(document.querySelectorAll('input[data-perspective]:checked'))
        .map((input) => input.dataset.perspective)
        .filter((name) => Object.prototype.hasOwnProperty.call(perspectiveLenses, name));
      if (selected.length < 2) return toast('Choose at least two perspectives to compare.');
      perspectiveQuestion = question;
      selectedPerspectives = selected;
      perspectiveResult = buildPerspectiveBrief(question, selected);
      perspectiveSaved = false;
      render();
      $('announce').textContent = `Perspective brief built with ${selected.length} lenses.`;
      return;
    }
    if (event.target.id === 'taskForm') {
      event.preventDefault();
      const input = $('taskText');
      if (input.value.trim() && current().tasks.length >= 300) return toast('A project can contain at most 300 tasks.');
      if (input.value.trim()) current().tasks.push({ id: `task-${Date.now()}`, text: input.value.trim(), done: false });
      save(); renderPanel();
    }
  });
  document.addEventListener('change', (event) => {
    if (event.target.id === 'ollamaModel') {
      aiConfig.model = event.target.value;
      saveAIConfig();
      updateAIChrome();
      return;
    }
    if (event.target.dataset.perspective !== undefined) {
      selectedPerspectives = Array.from(document.querySelectorAll('input[data-perspective]:checked'))
        .map((input) => input.dataset.perspective)
        .filter((name) => Object.prototype.hasOwnProperty.call(perspectiveLenses, name));
      perspectiveResult = null;
      perspectiveSaved = false;
      const output = $('perspectiveOutput');
      if (output) output.textContent = 'Perspective selection changed. Build a new brief to refresh the comparison.';
      return;
    }
    if (event.target.dataset.task === undefined) return;
    const index = Number(event.target.dataset.task);
    if (!Number.isInteger(index) || !current().tasks[index]) return;
    current().tasks[index].done = event.target.checked;
    save();
    renderPanel();
  });

  document.addEventListener('input', (event) => {
    if (event.target.id === 'perspectiveQuestion') {
      perspectiveQuestion = event.target.value;
      if (perspectiveResult) {
        perspectiveResult = null;
        perspectiveSaved = false;
        const output = $('perspectiveOutput');
        if (output) output.textContent = 'Your question changed. Build a new brief to refresh the comparison.';
      }
    }
    if (event.target.id === 'draftEditor') {
      current().draft = event.target.value; save();
      const count = document.querySelector('#draftWordCount');
      if (count) count.textContent = `${wordCount(event.target.value)} words · Changes remain on this device.`;
    }
    if (event.target.id === 'projectSearch') searchProjects(event.target.value);
  });

  $('composer').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (aiBusy || chatSubmitting) return;
    const text = $('input').value.trim();
    if (!text) return;
    if (text.length > 10000) return toast('Messages are limited to 10,000 characters.');
    chatSubmitting = true;
    updateAIChrome();
    try { await submitChat(text); }
    finally {
      chatSubmitting = false;
      autoGrowInput();
      updateAIChrome();
      $('input').focus();
    }
  });
  $('jsonFile').addEventListener('change', async (event) => {
    if (importBusy) return;
    importBusy = true;
    const importButton = document.querySelector('[data-action="importJSON"]');
    if (importButton) importButton.disabled = true;
    toast('Importing project data…');
    try { await importProject(event.target.files[0]); }
    catch (error) {
      const detail = error instanceof SyntaxError
        ? 'That file is not valid JSON. Choose a Prism project export and try again.'
        : error.message;
      toast(`Import failed: ${detail}`);
    } finally {
      importBusy = false;
      event.target.value = '';
      if (screen === 'Settings') render();
    }
  });
  $('input').addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault(); $('composer').requestSubmit();
    }
  });
  $('input').addEventListener('input', () => {
    autoGrowInput();
    updateComposerCount();
    updateAIChrome();
  });
  $('view').addEventListener('scroll', () => {
    if (screen !== 'Chat') return;
    chatStickToBottom = chatIsNearBottom($('view'));
    updateJumpLatest();
  }, { passive: true });
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault(); handleAction('search');
    }
    const sidebar = $('sidebar');
    if (event.key === 'Escape') {
      if ($('dialog').open) {
        $('dialog').close();
        return;
      }
      if (publicMenuOpen) {
        setPublicMenu(false, true);
        return;
      }
      if (sidebar.classList.contains('open')) { setMobileMenu(false); return; }
      // The app offer is inline, so it only gets Escape once no overlay is open.
      const offer = document.querySelector('.app-offer');
      if (offer) {
        const wasInside = typeof offer.contains === 'function' && offer.contains(document.activeElement);
        event.preventDefault();
        dismissGetApp();
        render();
        if (wasInside && $('input')) $('input').focus();
        toast('App offer dismissed.');
        return;
      }
    }
    const workflowTab = event.target && event.target.closest && event.target.closest('[data-workflow-tab]');
    if (workflowTab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      const ids = Object.keys(publicWorkflows);
      const currentIndex = ids.indexOf(workflowTab.dataset.workflowTab);
      const nextIndex = event.key === 'Home' ? 0
        : event.key === 'End' ? ids.length - 1
          : (currentIndex + (event.key === 'ArrowRight' ? 1 : ids.length - 1)) % ids.length;
      event.preventDefault();
      selectWorkflow(ids[nextIndex], true);
    }
    if (event.key === 'Tab' && sidebar.classList.contains('open')) {
      const focusable = Array.from(sidebar.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), [tabindex]:not([tabindex="-1"])'));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last && last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first && first.focus();
      }
    }
  });

  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('offline', () => {
      setSaveStatus('Offline · saved work stays on this device', 'offline');
      if ($('announce')) $('announce').textContent = 'You are offline. Your saved browser data remains available.';
      if (screen === 'Settings') render();
      else updateAIChrome();
    });
    window.addEventListener('online', () => {
      setSaveStatus('Back online · saved in this browser');
      if ($('announce')) $('announce').textContent = 'Network connection restored.';
      if (screen === 'Settings') render();
      else updateAIChrome();
    });
  }

  // The page policy deliberately omits frame-ancestors, which browsers ignore in a
  // meta tag. Refuse to run the workspace inside someone else's frame instead.
  function isFramedByAnotherPage() {
    try {
      return Boolean(window.top) && window.top !== window.self;
    } catch (error) {
      return true;
    }
  }
  if (isFramedByAnotherPage()) {
    const view = $('view');
    if (view) {
      view.innerHTML = '<div class="page container"><h1>Open Prism AI in its own tab</h1>' +
        '<p>This workspace will not run inside another site frame. Open it directly to keep your saved projects private.</p>' +
        '<p><a href="https://prismai-labs.github.io/Prism-Ai/" target="_blank" rel="noopener noreferrer">Open the Prism AI workspace</a></p></div>';
    }
    return;
  }

  load();
  loadAIConfig();
  render();
  applyLandingHash();
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('hashchange', applyLandingHash);
  }
  if (aiConfig.enabled) connectAI(true);
})();
