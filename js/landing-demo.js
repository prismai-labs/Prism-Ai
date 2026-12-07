/**
 * ============================================================================
 * PRISM AI — IN-PAGE INTERACTIVE DEMO CONTROLLER (index.html#demo)
 * ============================================================================
 * Plays a deterministic 4-step research walkthrough inside index.html#demo,
 * supports Pause/Skip/Restart, interactive citation-to-source linking,
 * clickable prompt chips, live "What will be sent?" payload previews, and
 * optional local Ollama streaming without redirecting away from the page.
 */

(function (global) {
  "use strict";

  const PrismAI = (global.PrismAI = global.PrismAI || {});

  const STORAGE_KEY_AI = "prism_landing_ollama_v1";
  const STORAGE_KEY_THEME = "prism_landing_theme_v1";
  const MAX_TAGS_RESPONSE_CHARS = 1048576;
  const MAX_STREAM_LINE_CHARS = 16384;
  const MAX_STREAM_BUFFER_CHARS = 32768;
  const MAX_HISTORY_CHARS = 48000;
  const MAX_DRAFT_CHARS = 8000;
  const MAX_GENERATED_TOKENS = 2048;

  const SAMPLE_SOURCES = [
    {
      id: "1",
      key: "mercer2025",
      authors: "Mercer & Lin (2025)",
      title: "Grounded Synthesis in Multi-Document Research Workflows",
      venue: "Journal of Scholarly Tooling · Sample Card",
      finding:
        "Inline source cards paired with paragraph-level citations cut unsupported synthesis claims by 41% across 28 controlled graduate drafting sessions.",
    },
    {
      id: "2",
      key: "alvarez2026",
      authors: "Alvarez et al. (2026)",
      title: "Citation Recall Under Chunk-Boundary Drift",
      venue: "Open Retrieval Workshop · Sample Card",
      finding:
        "Preserving 120-word paragraph overlap and structured section headings keeps cross-paper attribution recall at 93.4% compared with fixed 512-token splits (78.1%).",
    },
    {
      id: "3",
      key: "sato2026",
      authors: "Sato & Okafor (2026)",
      title: "Local-First Academic Authoring With Open-Weight Models",
      venue: "Computational Humanities Notes · Sample Card",
      finding:
        "Quantized 8B–14B local Ollama models achieve parity with frontier models on outline synthesis when constrained to user-verified excerpts and explicit uncertainty flags.",
    },
  ];

  const WALKTHROUGH_QUESTION =
    "Compare the 3 added sources and draft a short cited synthesis on context retention and citation accuracy.";

  const WALKTHROUGH_DRAFT =
    "Recent tooling studies converge on two practices for trustworthy academic drafting.\n\n" +
    "First, retrieval segmentation directly governs attribution accuracy: preserving overlapping paragraph boundaries retains 93.4% citation recall versus 78.1% under rigid fixed-width chunking [2]. " +
    "Second, surfacing claim-level source cards inside the drafting pane reduces unsupported generalizations by 41% while accelerating verification against primary tables [1].\n\n" +
    "When paired with user-curated excerpts, local open-weight models running in Ollama match cloud baselines on structured synthesis without transmitting private notes off-device [3]. Always verify quoted metrics against each original PDF before compiling to LaTeX [1] [2].";

  const CHIP_SCRIPTS = {
    compare: {
      prompt: "Compare the 3 sources",
      reply:
        "Source comparison (Sample mode · fictional demo cards):\n\n" +
        "• Scope & focus: [1] measures human drafting accuracy when source cards stay visible alongside chat, [2] benchmarks automated retrieval chunking strategies, and [3] evaluates local 8B–14B open-weight models.\n" +
        "• Strongest quantitative signal: [2] reports a 15.3-point recall gain (93.4% vs. 78.1%) from boundary-aware chunking, while [1] documents a 41% drop in unsupported claims.\n" +
        "• Shared takeaway: Keep excerpts inspectable in the workspace [1] and constrain synthesis strictly to loaded notes [3].",
    },
    draft: {
      prompt: "Draft a cited introduction",
      reply:
        "Draft introduction paragraph (Sample mode):\n\n" +
        "Automated research assistants frequently degrade trust when retrieval pipelines sever claims from surrounding context [2] or hide source excerpts behind opaque summaries [1]. " +
        "A local-first architecture addresses both constraints by pairing boundary-preserving source cards [1] [2] with on-device inference [3], giving authors auditable prose ready for LaTeX review in Prism Studio.",
    },
    verify: {
      prompt: "List claims to verify",
      reply:
        "Verification checklist before citing in your paper (Sample mode):\n\n" +
        "1. Confirm the 41% reduction baseline, cohort size (n=28), and statistical bounds in [1].\n" +
        "2. Check whether the 93.4% vs. 78.1% citation recall gap in [2] holds for tables and equations.\n" +
        "3. Validate hardware VRAM requirements for the 8B–14B quantized models benchmarked in [3].\n" +
        "Note: Because these three cards are fictional sample records, replace them with your own papers before submitting work.",
    },
  };

  const STEP_LABELS = {
    0: "Ready — click Live demo to run the 4-step walkthrough",
    1: "Step 1 of 4 — Adding 3 sample sources to the project tray",
    2: "Step 2 of 4 — Asking a synthesis question",
    3: "Step 3 of 4 — Drafting a cited response",
    4: "Step 4 of 4 — Walkthrough complete",
  };

  const state = {
    step: 0, // 0 idle, 1 sources, 2 question, 3 cited draft, 4 complete
    running: false,
    paused: false,
    sourcesLoaded: 0,
    messages: [],
    streamingMsg: null, // { id, fullText, shownChars, statusLabel }
    highlightedSourceId: null,
    activeChipRun: false,
    aiAbortController: null,
    timers: new Set(),
    rafId: 0,
    runToken: 0,
    ollama: {
      enabled: false,
      baseUrl: "http://localhost:11434",
      model: "llama3.2",
      remoteConfirmed: false,
      models: [],
    },
  };

  function $(id) {
    return document.getElementById(id);
  }

  function prefersReducedMotion() {
    return (
      typeof global.matchMedia === "function" &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function announce(text) {
    const el = $("landing-status");
    if (el) el.textContent = text;
  }

  function schedule(fn, delayMs, expectedToken) {
    const token = expectedToken !== undefined ? expectedToken : state.runToken;
    const id = global.setTimeout(function () {
      state.timers.delete(id);
      if (token !== state.runToken || state.paused) return;
      fn();
    }, delayMs);
    state.timers.add(id);
    return id;
  }

  function clearTimers() {
    state.timers.forEach(function (id) {
      global.clearTimeout(id);
    });
    state.timers.clear();
    if (state.rafId && typeof global.cancelAnimationFrame === "function") {
      global.cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
  }

  function abortLiveRequest() {
    if (state.aiAbortController) {
      try {
        state.aiAbortController.abort();
      } catch (_err) {
        // Ignore abort errors
      }
      state.aiAbortController = null;
    }
    const stopBtn = $("demo-stop-btn");
    if (stopBtn) stopBtn.hidden = true;
  }

  function isLoopbackHost(hostname) {
    const host = String(hostname || "").toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost");
  }

  function validateOllamaUrl(rawUrl) {
    const trimmed = String(rawUrl || "").trim().replace(/\/+$/, "");
    let parsed;
    try {
      parsed = new URL(trimmed);
    } catch (_err) {
      throw new Error("Enter a valid Ollama URL such as http://localhost:11434.");
    }
    if (parsed.username || parsed.password) {
      throw new Error("Ollama URL cannot embed credentials.");
    }
    if (parsed.hostname === "[::1]") {
      parsed.hostname = "localhost";
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Ollama URL must use http:// (localhost only) or https://.");
    }
    const local = isLoopbackHost(parsed.hostname);
    if (parsed.protocol === "http:" && !local) {
      throw new Error("Remote HTTP Ollama URLs are rejected. Use HTTPS for non-local hosts or http://localhost:11434 locally.");
    }
    return {
      originUrl: parsed.origin,
      isRemote: !local,
    };
  }

  function persistOllamaConfig() {
    try {
      // Never auto-enable remote non-loopback servers across sessions without fresh confirmation.
      const toStore = {
        enabled: state.ollama.enabled && !isLoopbackCheck(state.ollama.baseUrl).isRemote,
        baseUrl: state.ollama.baseUrl,
        model: state.ollama.model,
      };
      global.localStorage.setItem(STORAGE_KEY_AI, JSON.stringify(toStore));
    } catch (_err) {
      // Ignore storage quota / privacy mode restrictions
    }
  }

  function isLoopbackCheck(urlStr) {
    try {
      const p = new URL(urlStr);
      return { isRemote: !isLoopbackHost(p.hostname) };
    } catch (_err) {
      return { isRemote: true };
    }
  }

  function loadStoredState() {
    try {
      const savedTheme = global.localStorage.getItem(STORAGE_KEY_THEME);
      if (savedTheme === "light" || savedTheme === "dark") {
        applyTheme(savedTheme, false);
      }
      const rawAi = global.localStorage.getItem(STORAGE_KEY_AI);
      if (rawAi) {
        const parsed = JSON.parse(rawAi);
        if (parsed && typeof parsed.baseUrl === "string") {
          const checked = validateOllamaUrl(parsed.baseUrl);
          state.ollama.baseUrl = checked.originUrl;
          state.ollama.enabled = Boolean(parsed.enabled) && !checked.isRemote;
        }
        if (parsed && typeof parsed.model === "string" && parsed.model.trim()) {
          state.ollama.model = parsed.model.trim();
        }
      }
    } catch (_err) {
      // Safe fallback to defaults
    }
  }

  function applyTheme(theme, save) {
    const next = theme === "light" ? "light" : "dark";
    const rootEl = document.documentElement;
    if (rootEl && rootEl.classList) {
      rootEl.classList.add("prism-theme-switching");
      rootEl.setAttribute("data-theme", next);
      if (typeof global.requestAnimationFrame === "function") {
        global.requestAnimationFrame(function () {
          global.requestAnimationFrame(function () {
            rootEl.classList.remove("prism-theme-switching");
          });
        });
      } else {
        rootEl.classList.remove("prism-theme-switching");
      }
    } else if (rootEl) {
      rootEl.setAttribute("data-theme", next);
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", next === "light" ? "#f5f4f8" : "#0f0e15");
    }
    const toggleBtn = $("theme-toggle-btn");
    if (toggleBtn) {
      const isLight = next === "light";
      toggleBtn.setAttribute("aria-pressed", String(isLight));
      toggleBtn.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
      const iconSpan = toggleBtn.querySelector("span[aria-hidden]");
      const labelSpan = toggleBtn.querySelector(".theme-toggle-text");
      if (iconSpan) iconSpan.textContent = isLight ? "☾" : "☀";
      if (labelSpan) labelSpan.textContent = isLight ? "Dark" : "Light";
    }
    if (save !== false) {
      try {
        global.localStorage.setItem(STORAGE_KEY_THEME, next);
      } catch (_err) {
        // Ignore
      }
    }
  }

  function getHistoryCharCount() {
    return state.messages.reduce(function (sum, item) {
      return sum + (item.text ? item.text.length : 0);
    }, 0);
  }

  function updateConnectionIndicators() {
    const navBadge = $("connectionBadge");
    const modePill = $("demo-mode-pill");
    const composerStatus = $("demo-composer-status");
    const scopeBadge = $("what-sent-scope-badge");
    const summaryEl = $("what-sent-summary");

    if (state.ollama.enabled) {
      const host = (function () {
        try {
          return new URL(state.ollama.baseUrl).host;
        } catch (_err) {
          return "Ollama";
        }
      })();
      if (navBadge) {
        navBadge.textContent = "Ollama: " + state.ollama.model;
        navBadge.classList.add("is-connected");
      }
      if (modePill) {
        modePill.textContent = "Live Ollama (" + host + ")";
      }
      if (composerStatus) {
        composerStatus.textContent = "Live Ollama (" + state.ollama.model + " @ " + host + ") · Verify outputs";
      }
      if (scopeBadge) {
        scopeBadge.textContent = host;
      }
      if (summaryEl) {
        summaryEl.textContent =
          "Messages and active sample source summaries (capped at 48,000 history chars) are sent directly to " +
          state.ollama.baseUrl +
          "/api/chat.";
      }
    } else {
      if (navBadge) {
        navBadge.textContent = "Sample mode";
        navBadge.classList.remove("is-connected");
      }
      if (modePill) {
        modePill.textContent = "Sample mode";
      }
      if (composerStatus) {
        composerStatus.textContent = "Sample mode · connect Ollama in Settings for live AI";
      }
      if (scopeBadge) {
        scopeBadge.textContent = "Local browser only";
      }
      if (summaryEl) {
        summaryEl.innerHTML =
          "In Sample mode, <strong>0 bytes</strong> leave your browser. Scripted walkthroughs and example chips run locally from static data.";
      }
    }
    updateWhatWillBeSentPreview();
  }

  function updateWhatWillBeSentPreview() {
    const pre = $("what-sent-preview");
    if (!pre) return;
    const input = $("demo-chat-input");
    const draftValue = input ? String(input.value || "").slice(0, MAX_DRAFT_CHARS) : "";
    const activeSources = SAMPLE_SOURCES.slice(0, state.sourcesLoaded).map(function (s) {
      return "[" + s.id + "] " + s.authors;
    });
    const payload = state.ollama.enabled
      ? {
          mode: "live-ollama",
          destination: state.ollama.baseUrl + "/api/chat",
          model: state.ollama.model,
          stream: true,
          sourcesAttached: activeSources,
          historyChars: Math.min(getHistoryCharCount(), MAX_HISTORY_CHARS),
          nextPrompt: draftValue || WALKTHROUGH_QUESTION,
        }
      : {
          mode: "sample-mode",
          destination: "None (stays inside browser memory)",
          sourcesAttached: activeSources.length ? activeSources : ["(3 sample cards load on Step 1)"],
          historyChars: Math.min(getHistoryCharCount(), MAX_HISTORY_CHARS),
          nextPrompt: draftValue || WALKTHROUGH_QUESTION,
        };
    pre.textContent = JSON.stringify(payload, null, 2);
  }

  function updateProgressUI() {
    const labelEl = $("demo-step-label");
    const counterEl = $("demo-step-counter");
    const barEl = $("demo-progressbar");
    const fillEl = $("demo-progress-fill");
    const pauseBtn = $("demo-pause-btn");
    const skipBtn = $("demo-skip-btn");
    const playBtn = $("demo-play-btn");
    const completeCta = $("demo-complete-cta");

    const baseText = STEP_LABELS[state.step] || STEP_LABELS[0];
    if (labelEl) {
      labelEl.textContent = state.paused ? baseText + " (Paused)" : baseText;
    }
    if (counterEl) {
      counterEl.textContent = "Step " + state.step + " of 4";
    }
    if (barEl) {
      barEl.setAttribute("aria-valuenow", String(state.step));
      barEl.setAttribute("aria-valuetext", "Step " + state.step + " of 4");
    }
    if (fillEl) {
      fillEl.setAttribute("data-step", String(state.step));
    }

    document.querySelectorAll("[data-step-pill]").forEach(function (pill) {
      const idx = Number(pill.getAttribute("data-step-pill"));
      pill.classList.toggle("is-active", state.step === idx && state.step < 4);
      pill.classList.toggle("is-done", state.step > idx || (state.step === 4 && idx === 4));
    });

    if (pauseBtn) {
      const canPause = state.running && state.step > 0 && state.step < 4;
      pauseBtn.disabled = !canPause;
      pauseBtn.textContent = state.paused ? "Resume" : "Pause";
      pauseBtn.setAttribute("aria-pressed", String(state.paused));
    }
    if (skipBtn) {
      skipBtn.disabled = state.step >= 4;
    }
    if (playBtn) {
      playBtn.textContent = state.step >= 4 ? "Replay walkthrough" : state.running ? "Walkthrough running" : "Play walkthrough";
    }
    if (completeCta) {
      completeCta.hidden = state.step < 4;
    }
  }

  function clearCitationHighlights() {
    state.highlightedSourceId = null;
    document.querySelectorAll(".demo-source-card").forEach(function (card) {
      card.classList.remove("is-highlighted");
      card.setAttribute("aria-pressed", "false");
    });
    document.querySelectorAll(".cite-chip.is-linked").forEach(function (chip) {
      chip.classList.remove("is-linked");
    });
  }

  function highlightCitationPair(sourceId, scrollCardIntoView) {
    if (!sourceId) return;
    clearCitationHighlights();
    state.highlightedSourceId = String(sourceId);
    const card = document.querySelector('.demo-source-card[data-source-id="' + sourceId + '"]');
    if (card) {
      card.classList.add("is-highlighted");
      card.setAttribute("aria-pressed", "true");
      if (scrollCardIntoView && typeof card.scrollIntoView === "function") {
        card.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "nearest",
        });
      }
    }
    document.querySelectorAll('.cite-chip[data-cite="' + sourceId + '"]').forEach(function (chip) {
      chip.classList.add("is-linked");
    });
    const src = SAMPLE_SOURCES.find(function (item) {
      return item.id === String(sourceId);
    });
    if (src) {
      announce("Highlighted source [" + src.id + "]: " + src.authors + ".");
    }
  }

  function renderSources(newlyAddedIndex) {
    const container = $("demo-sources-list");
    const countEl = $("demo-sources-count");
    if (!container) return;

    if (countEl) {
      countEl.textContent = state.sourcesLoaded + " / " + SAMPLE_SOURCES.length + " loaded";
    }

    container.textContent = "";
    if (state.sourcesLoaded === 0) {
      const empty = document.createElement("p");
      empty.className = "demo-sources-empty";
      empty.textContent =
        "Three fictional sample papers load into this panel when the demo starts. Citations like [1] link directly to each card.";
      container.appendChild(empty);
      updateWhatWillBeSentPreview();
      return;
    }

    const visibleSources = SAMPLE_SOURCES.slice(0, state.sourcesLoaded);
    visibleSources.forEach(function (source, idxPos) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "demo-source-card";
      if (newlyAddedIndex === idxPos) {
        btn.classList.add("is-entering");
      }
      const isHighlighted = state.highlightedSourceId === source.id;
      if (isHighlighted) {
        btn.classList.add("is-highlighted");
      }
      btn.setAttribute("data-source-id", source.id);
      btn.setAttribute("aria-pressed", String(isHighlighted));

      const top = document.createElement("div");
      top.className = "demo-source-top";
      const idx = document.createElement("span");
      idx.className = "demo-source-index";
      idx.textContent = "[" + source.id + "] " + source.authors;
      const badge = document.createElement("span");
      badge.className = "demo-msg-tag";
      badge.textContent = "Sample source";
      top.appendChild(idx);
      top.appendChild(badge);

      const title = document.createElement("div");
      title.className = "demo-source-title";
      title.textContent = source.title;

      const meta = document.createElement("div");
      meta.className = "demo-source-meta";
      meta.textContent = source.venue;

      const finding = document.createElement("div");
      finding.className = "demo-source-finding";
      finding.textContent = source.finding;

      const srHint = document.createElement("span");
      srHint.className = "sr-only";
      srHint.textContent = " — Activate to highlight citations in chat";

      btn.appendChild(top);
      btn.appendChild(title);
      btn.appendChild(meta);
      btn.appendChild(finding);
      btn.appendChild(srHint);

      btn.addEventListener("click", function () {
        highlightCitationPair(source.id, false);
      });
      btn.addEventListener("mouseenter", function () {
        highlightCitationPair(source.id, false);
      });
      btn.addEventListener("mouseleave", clearCitationHighlights);

      container.appendChild(btn);
    });

    updateWhatWillBeSentPreview();
  }

  function appendRichCitedText(parentEl, rawText) {
    parentEl.textContent = "";
    const pattern = /\[(1|2|3)\]/g;
    let lastIdx = 0;
    let match;
    while ((match = pattern.exec(rawText)) !== null) {
      if (match.index > lastIdx) {
        parentEl.appendChild(document.createTextNode(rawText.slice(lastIdx, match.index)));
      }
      const sourceId = match[1];
      const src = SAMPLE_SOURCES.find(function (s) {
        return s.id === sourceId;
      });
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "cite-chip";
      if (state.highlightedSourceId === sourceId) {
        chip.classList.add("is-linked");
      }
      chip.setAttribute("data-cite", sourceId);
      chip.setAttribute(
        "aria-label",
        "View source " + sourceId + (src ? ": " + src.authors : "")
      );
      chip.textContent = "[" + sourceId + "]";
      chip.addEventListener("click", function () {
        highlightCitationPair(sourceId, true);
      });
      chip.addEventListener("mouseenter", function () {
        highlightCitationPair(sourceId, false);
      });
      chip.addEventListener("focus", function () {
        highlightCitationPair(sourceId, false);
      });
      chip.addEventListener("mouseleave", clearCitationHighlights);
      parentEl.appendChild(chip);
      lastIdx = pattern.lastIndex;
    }
    if (lastIdx < rawText.length) {
      parentEl.appendChild(document.createTextNode(rawText.slice(lastIdx)));
    }
  }

  function createMessageElement(msg, isStreaming) {
    const article = document.createElement("article");
    article.className = "demo-msg " + (msg.role === "user" ? "is-user" : "is-assistant");
    article.setAttribute("data-msg-id", msg.id);

    const head = document.createElement("div");
    head.className = "demo-msg-head";
    const author = document.createElement("span");
    author.className = "demo-msg-author" + (msg.role === "assistant" ? " is-prism" : "");
    author.textContent = msg.role === "user" ? "You" : "Prism Chat";
    head.appendChild(author);

    if (msg.tag) {
      const tag = document.createElement("span");
      tag.className = "demo-msg-tag";
      tag.textContent = msg.tag;
      head.appendChild(tag);
    }

    const body = document.createElement("div");
    body.className = "demo-msg-body" + (isStreaming ? " is-streaming" : "");
    appendRichCitedText(body, msg.text || "");

    article.appendChild(head);
    article.appendChild(body);
    if (msg.isErrorRecovery) {
      const actionRow = document.createElement("div");
      actionRow.className = "demo-msg-recovery";
      const sampleBtn = document.createElement("button");
      sampleBtn.type = "button";
      sampleBtn.className = "btn-outline btn-xs";
      sampleBtn.textContent = "Switch back to Sample mode";
      sampleBtn.addEventListener("click", function () {
        abortLiveRequest();
        state.ollama.enabled = false;
        persistOllamaConfig();
        updateConnectionIndicators();
        announce("Switched back to Sample mode.");
      });
      actionRow.appendChild(sampleBtn);
      article.appendChild(actionRow);
    }

    return article;
  }

  function renderAllMessages() {
    const log = $("demo-chat-log");
    if (!log) return;
    log.textContent = "";

    if (state.messages.length === 0) {
      const empty = document.createElement("div");
      empty.className = "demo-empty-state";
      empty.id = "demo-empty-state";

      const mark = document.createElement("img");
      mark.src = "assets/images/prism-mark.svg";
      mark.alt = "";
      mark.width = 34;
      mark.height = 28;
      mark.setAttribute("aria-hidden", "true");

      const h3 = document.createElement("h3");
      h3.textContent = "Watch 3 sources turn into a cited draft";

      const p = document.createElement("p");
      p.textContent =
        "Click Live demo or any example prompt below. Everything runs in this chat in Sample mode using clearly labeled fictional sources—no account or external network request required.";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-lavender btn-sm";
      btn.id = "demo-empty-start-btn";
      btn.setAttribute("data-start-demo", "");
      btn.textContent = "Start guided walkthrough";
      btn.addEventListener("click", function () {
        startDemo({ scroll: false });
      });

      empty.appendChild(mark);
      empty.appendChild(h3);
      empty.appendChild(p);
      empty.appendChild(btn);
      log.appendChild(empty);
      return;
    }

    state.messages.forEach(function (msg) {
      const streaming = Boolean(state.streamingMsg && state.streamingMsg.id === msg.id);
      log.appendChild(createMessageElement(msg, streaming));
    });
    log.scrollTop = log.scrollHeight;
  }

  function pushMessage(role, text, tag) {
    const msg = {
      id: "msg-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      role: role,
      text: text,
      tag: tag || "",
    };
    state.messages.push(msg);
    const log = $("demo-chat-log");
    if (log) {
      const empty = $("demo-empty-state");
      if (empty) empty.remove();
      log.appendChild(createMessageElement(msg, state.streamingMsg && state.streamingMsg.id === msg.id));
      log.scrollTop = log.scrollHeight;
    }
    updateWhatWillBeSentPreview();
    return msg;
  }

  function updateMessageDom(msg, isStreaming) {
    const log = $("demo-chat-log");
    if (!log) return;
    const node = log.querySelector('[data-msg-id="' + msg.id + '"] .demo-msg-body');
    if (!node) return;
    node.classList.toggle("is-streaming", Boolean(isStreaming));
    appendRichCitedText(node, msg.text || "");
    log.scrollTop = log.scrollHeight;
  }

  function driveSampleStream(stream, token) {
    const hasRaf = typeof global.requestAnimationFrame === "function";
    let lastTime = 0;
    let charCarry = 0;
    let pauseUntil = 0;
    const composerStatus = $("demo-composer-status");
    if (composerStatus && !state.ollama.enabled) {
      composerStatus.textContent = "Streaming sample response · citations link live to Sources";
    }

    function advanceBy(chars) {
      if (token !== state.runToken || state.paused || !state.streamingMsg) return false;
      const prevShown = stream.shownChars;
      const nextShown = Math.min(stream.fullText.length, prevShown + chars);
      if (nextShown <= prevShown) return true;

      const deltaSlice = stream.fullText.slice(prevShown, nextShown);
      stream.shownChars = nextShown;
      stream.msg.text = stream.fullText.slice(0, nextShown);
      const stillStreaming = nextShown < stream.fullText.length;
      updateMessageDom(stream.msg, stillStreaming);

      // Briefly pulse any source card whose citation [1], [2], [3] just appeared in text.
      const windowSlice = stream.fullText.slice(Math.max(0, prevShown - 3), nextShown);
      const citeMatch = windowSlice.match(/\[(1|2|3)\]/g);
      if (citeMatch && citeMatch.length) {
        const citedId = citeMatch[citeMatch.length - 1].replace(/[^1-3]/g, "");
        highlightCitationPair(citedId, false);
      }

      if (!stillStreaming) {
        const doneCb = stream.onDone;
        state.streamingMsg = null;
        state.rafId = 0;
        updateConnectionIndicators();
        if (doneCb) doneCb();
        return false;
      }

      // Add a brief natural breath after sentence breaks or colons.
      if (/[.:]\s$|\n$/.test(deltaSlice)) {
        pauseUntil = lastTime + 75;
      }
      return true;
    }

    if (!hasRaf) {
      const tickFallback = function () {
        if (token !== state.runToken || state.paused || !state.streamingMsg) return;
        const remaining = stream.fullText.length - stream.shownChars;
        const stepSize = Math.min(remaining, remaining > 140 ? 9 : 5);
        if (advanceBy(stepSize)) {
          schedule(tickFallback, 22, token);
        }
      };
      schedule(tickFallback, 32, token);
      return;
    }

    const frame = function (now) {
      state.rafId = 0;
      if (token !== state.runToken || state.paused || !state.streamingMsg) return;
      if (!lastTime) lastTime = now;
      if (now < pauseUntil) {
        state.rafId = global.requestAnimationFrame(frame);
        return;
      }
      const dt = Math.min(64, Math.max(8, now - lastTime));
      lastTime = now;
      // Adaptive speed (~210 chars/sec) keeps long drafts crisp at 60fps.
      charCarry += (dt / 1000) * 215;
      const whole = Math.floor(charCarry);
      if (whole >= 1) {
        charCarry -= whole;
        if (!advanceBy(whole)) return;
      }
      state.rafId = global.requestAnimationFrame(frame);
    };

    state.rafId = global.requestAnimationFrame(frame);
  }

  function streamSampleReply(fullText, tag, onDone) {
    const token = state.runToken;
    const msg = pushMessage("assistant", "", tag);

    if (prefersReducedMotion()) {
      msg.text = fullText;
      updateMessageDom(msg, false);
      updateWhatWillBeSentPreview();
      if (onDone) onDone();
      return;
    }

    state.streamingMsg = {
      id: msg.id,
      msg: msg,
      fullText: fullText,
      shownChars: 0,
      onDone: onDone || null,
    };

    driveSampleStream(state.streamingMsg, token);
  }

  function runWalkthroughStep(stepNumber, token) {
    if (token !== state.runToken || state.paused) return;

    if (stepNumber === 1) {
      state.step = 1;
      state.sourcesLoaded = 0;
      renderSources(-1);
      updateProgressUI();
      pushMessage(
        "assistant",
        "Loading 3 fictional sample sources into the Project Sources tray: [1] Mercer & Lin (2025), [2] Alvarez et al. (2026), and [3] Sato & Okafor (2026).",
        "Sample data · Step 1"
      );

      if (prefersReducedMotion()) {
        state.sourcesLoaded = 3;
        renderSources(-1);
        schedule(function () {
          runWalkthroughStep(2, token);
        }, 180, token);
        return;
      }

      schedule(function () {
        state.sourcesLoaded = 1;
        renderSources(0);
        schedule(function () {
          state.sourcesLoaded = 2;
          renderSources(1);
          schedule(function () {
            state.sourcesLoaded = 3;
            renderSources(2);
            schedule(function () {
              runWalkthroughStep(2, token);
            }, 420, token);
          }, 260, token);
        }, 260, token);
      }, 240, token);
      return;
    }

    if (stepNumber === 2) {
      state.sourcesLoaded = 3;
      renderSources(-1);
      state.step = 2;
      updateProgressUI();
      pushMessage("user", WALKTHROUGH_QUESTION, "Research question");
      schedule(function () {
        runWalkthroughStep(3, token);
      }, prefersReducedMotion() ? 120 : 500, token);
      return;
    }

    if (stepNumber === 3) {
      state.sourcesLoaded = 3;
      renderSources(-1);
      state.step = 3;
      updateProgressUI();
      streamSampleReply(
        WALKTHROUGH_DRAFT,
        "Sample draft · Click [1] [2] [3] to inspect sources",
        function () {
          if (token !== state.runToken || state.paused) return;
          runWalkthroughStep(4, token);
        }
      );
      return;
    }

    if (stepNumber === 4) {
      state.sourcesLoaded = 3;
      renderSources(-1);
      clearCitationHighlights();
      state.step = 4;
      state.running = false;
      state.paused = false;
      updateProgressUI();
      updateConnectionIndicators();
      announce("Walkthrough complete. You can ask a follow-up question, click a prompt chip, or download Prism for Windows.");
    }
  }

  function startDemo(options) {
    const opts = options || {};
    const shouldScroll = opts.scroll !== false;
    const demoSection = $("demo");
    if (shouldScroll && demoSection && typeof demoSection.scrollIntoView === "function") {
      demoSection.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start",
      });
    }

    abortLiveRequest();
    clearTimers();
    state.runToken += 1;
    const token = state.runToken;

    state.step = 1;
    state.running = true;
    state.paused = false;
    state.streamingMsg = null;
    state.messages = [];
    state.sourcesLoaded = 0;
    clearCitationHighlights();
    renderAllMessages();
    renderSources(-1);
    updateProgressUI();

    runWalkthroughStep(1, token);
    announce("Started Prism Chat walkthrough inside the page.");
  }

  function pauseOrResumeDemo() {
    if (!state.running || state.step >= 4) return;
    if (!state.paused) {
      state.paused = true;
      clearTimers();
      updateProgressUI();
      announce("Walkthrough paused at step " + state.step + " of 4.");
      return;
    }

    state.paused = false;
    updateProgressUI();
    const token = state.runToken;

    if (state.streamingMsg) {
      driveSampleStream(state.streamingMsg, token);
      announce("Resumed walkthrough streaming.");
      return;
    }

    if (state.step === 1) {
      if (state.sourcesLoaded < 3) {
        state.sourcesLoaded = 3;
        renderSources(-1);
      }
      runWalkthroughStep(2, token);
    } else if (state.step === 2) {
      runWalkthroughStep(3, token);
    } else if (state.step === 3) {
      runWalkthroughStep(4, token);
    }
    announce("Resumed walkthrough.");
  }

  function skipStep() {
    if (state.step >= 4) return;
    abortLiveRequest();
    clearTimers();
    state.runToken += 1;
    const token = state.runToken;
    state.paused = false;

    if (state.step === 0) {
      state.running = true;
      state.sourcesLoaded = 3;
      renderSources();
      pushMessage(
        "assistant",
        "Loaded 3 fictional sample sources: [1] Mercer & Lin (2025), [2] Alvarez et al. (2026), and [3] Sato & Okafor (2026).",
        "Sample data · Step 1"
      );
      runWalkthroughStep(2, token);
      return;
    }

    if (state.step === 1) {
      state.running = true;
      state.sourcesLoaded = 3;
      renderSources();
      runWalkthroughStep(2, token);
      return;
    }

    if (state.step === 2) {
      state.running = true;
      state.sourcesLoaded = 3;
      renderSources();
      state.step = 3;
      updateProgressUI();
      pushMessage("assistant", WALKTHROUGH_DRAFT, "Sample draft · Click [1] [2] [3] to inspect sources");
      runWalkthroughStep(4, token);
      return;
    }

    if (state.step === 3) {
      if (state.streamingMsg) {
        state.streamingMsg.msg.text = state.streamingMsg.fullText;
        updateMessageDom(state.streamingMsg.msg, false);
        state.streamingMsg = null;
      } else {
        pushMessage("assistant", WALKTHROUGH_DRAFT, "Sample draft · Click [1] [2] [3] to inspect sources");
      }
      runWalkthroughStep(4, token);
    }
  }

  function restartDemo() {
    startDemo({ scroll: false });
  }

  function ensureDemoSourcesReady() {
    if (state.sourcesLoaded < SAMPLE_SOURCES.length) {
      state.sourcesLoaded = SAMPLE_SOURCES.length;
      renderSources();
    }
    if (state.step < 4) {
      state.step = 4;
      state.running = false;
      state.paused = false;
      updateProgressUI();
    }
  }

  async function streamLiveOllamaReply(userPrompt) {
    abortLiveRequest();
    const controller = new AbortController();
    state.aiAbortController = controller;
    const stopBtn = $("demo-stop-btn");
    if (stopBtn) stopBtn.hidden = false;

    const assistantMsg = pushMessage("assistant", "", "Live Ollama · " + state.ollama.model);
    updateMessageDom(assistantMsg, true);

    const sourcesContext = SAMPLE_SOURCES.map(function (s) {
      return "[" + s.id + "] " + s.authors + " — " + s.title + ": " + s.finding;
    }).join("\n");

    const historyWindow = [];
    let runningChars = 0;
    for (let i = state.messages.length - 2; i >= 0; i--) {
      const m = state.messages[i];
      const len = (m.text || "").length;
      if (runningChars + len > MAX_HISTORY_CHARS) break;
      historyWindow.unshift({ role: m.role === "assistant" ? "assistant" : "user", content: m.text || "" });
      runningChars += len;
    }

    const requestBody = {
      model: state.ollama.model,
      stream: true,
      options: {
        num_predict: MAX_GENERATED_TOKENS,
      },
      messages: [
        {
          role: "system",
          content:
            "You are Prism Chat, an academic research assistant. Cite the active sample sources cleanly as [1], [2], or [3] when relevant:\n" +
            sourcesContext,
        },
      ]
        .concat(historyWindow)
        .concat([{ role: "user", content: userPrompt }]),
    };

    try {
      const response = await global.fetch(state.ollama.baseUrl + "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
        redirect: "error",
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error("Ollama returned HTTP " + response.status + ".");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      try {
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          buffer += decoder.decode(chunk.value, { stream: true });
          if (buffer.length > MAX_STREAM_BUFFER_CHARS) {
            await reader.cancel();
            throw new Error("Ollama stream buffer exceeded safety limit.");
          }
          let newlineIndex;
          while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
            const line = buffer.slice(0, newlineIndex).trim();
            buffer = buffer.slice(newlineIndex + 1);
            if (!line || line.length > MAX_STREAM_LINE_CHARS) continue;
            try {
              const payload = JSON.parse(line);
              if (payload.message && typeof payload.message.content === "string") {
                assistantMsg.text += payload.message.content;
                updateMessageDom(assistantMsg, true);
              }
            } catch (_parseErr) {
              // Ignore malformed partial line
            }
          }
        }
      } finally {
        reader.releaseLock();
      }

      if (!assistantMsg.text) {
        assistantMsg.text = "(No text returned by " + state.ollama.model + ".)";
      }
      updateMessageDom(assistantMsg, false);
    } catch (err) {
      if (err && err.name === "AbortError") {
        assistantMsg.text += (assistantMsg.text ? "\n\n" : "") + "[Stopped by user.]";
        updateMessageDom(assistantMsg, false);
      } else {
        assistantMsg.text =
          "Could not reach Ollama at " +
          state.ollama.baseUrl +
          " (" +
          (err && err.message ? err.message : "connection failed") +
          "). Check Settings or switch back to Sample mode.";
        assistantMsg.isErrorRecovery = true;
        renderAllMessages();
      }
    } finally {
      state.aiAbortController = null;
      if (stopBtn) stopBtn.hidden = true;
      updateWhatWillBeSentPreview();
    }
  }

  function buildSampleFollowUpReply(userText) {
    const q = userText.toLowerCase();
    if (q.includes("source") || q.includes("compare") || q.includes("metric") || q.includes("number")) {
      return CHIP_SCRIPTS.compare.reply;
    }
    if (q.includes("latex") || q.includes("draft") || q.includes("intro") || q.includes("write") || q.includes("paper")) {
      return CHIP_SCRIPTS.draft.reply;
    }
    if (q.includes("verify") || q.includes("check") || q.includes("claim") || q.includes("hallucinat")) {
      return CHIP_SCRIPTS.verify.reply;
    }
    return (
      "Sample mode reply (canned demo output — connect Ollama in Settings for live AI):\n\n" +
      "Your question touches on how [1], [2], and [3] structure evidence inside Prism Chat. " +
      "Mercer & Lin [1] highlight visible source cards for claim review, Alvarez et al. [2] emphasize preserving paragraph context boundaries (93.4% recall), and Sato & Okafor [3] note that local open-weight models stay effective when grounded strictly in user-checked excerpts."
    );
  }

  function handleChipClick(chipId) {
    const script = CHIP_SCRIPTS[chipId];
    if (!script) return;
    abortLiveRequest();
    clearTimers();
    state.runToken += 1;
    state.streamingMsg = null;
    state.paused = false;

    ensureDemoSourcesReady();
    pushMessage("user", script.prompt, "Example prompt");

    if (state.ollama.enabled) {
      streamLiveOllamaReply(script.prompt);
    } else {
      streamSampleReply(script.reply, "Sample mode · Cited reply");
    }
  }

  function handleUserSubmit(rawText) {
    const cleaned = String(rawText || "").trim().slice(0, MAX_DRAFT_CHARS);
    if (!cleaned) return;
    abortLiveRequest();
    clearTimers();
    state.runToken += 1;
    state.streamingMsg = null;
    state.paused = false;

    ensureDemoSourcesReady();
    pushMessage("user", cleaned);

    if (state.ollama.enabled) {
      streamLiveOllamaReply(cleaned);
    } else {
      streamSampleReply(buildSampleFollowUpReply(cleaned), "Sample mode");
    }
  }

  let lastDialogTrigger = null;

  function openSettingsDialog() {
    const dialog = $("ollama-settings-dialog");
    if (!dialog) return;
    lastDialogTrigger = document.activeElement;
    const urlInput = $("ollama-url-input");
    const modelInput = $("ollama-model-input");
    const statusEl = $("ollama-settings-status");
    const remoteWrap = $("ollama-remote-confirm-wrap");
    const remoteCheck = $("ollama-remote-confirm");

    if (urlInput) urlInput.value = state.ollama.baseUrl;
    if (modelInput) modelInput.value = state.ollama.model;
    if (remoteCheck) remoteCheck.checked = state.ollama.remoteConfirmed;
    if (remoteWrap) {
      try {
        remoteWrap.hidden = !validateOllamaUrl(state.ollama.baseUrl).isRemote;
      } catch (_err) {
        remoteWrap.hidden = true;
      }
    }
    if (statusEl) {
      statusEl.textContent = state.ollama.enabled
        ? "Connected to " + state.ollama.baseUrl + " (model: " + state.ollama.model + ")."
        : "Currently in Sample mode. Connect a local Ollama server at http://localhost:11434 for live AI replies inside this chat.";
    }
    if (typeof dialog.showModal === "function" && !dialog.open) {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }

  function closeSettingsDialog() {
    const dialog = $("ollama-settings-dialog");
    if (!dialog) return;
    if (typeof dialog.close === "function" && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
    if (lastDialogTrigger && typeof lastDialogTrigger.focus === "function") {
      lastDialogTrigger.focus();
      lastDialogTrigger = null;
    }
  }

  async function handleConnectOllama(event) {
    event.preventDefault();
    const urlInput = $("ollama-url-input");
    const modelInput = $("ollama-model-input");
    const statusEl = $("ollama-settings-status");
    const remoteWrap = $("ollama-remote-confirm-wrap");
    const remoteCheck = $("ollama-remote-confirm");
    const discoveredWrap = $("ollama-discovered-wrap");
    const discoveredSelect = $("ollama-discovered-select");

    let checked;
    try {
      checked = validateOllamaUrl(urlInput ? urlInput.value : "");
    } catch (err) {
      if (statusEl) statusEl.textContent = err.message;
      return;
    }

    if (checked.isRemote) {
      if (remoteWrap) remoteWrap.hidden = false;
      if (!remoteCheck || !remoteCheck.checked) {
        if (statusEl) {
          statusEl.textContent =
            "Remote HTTPS Ollama servers require explicit consent. Check the confirmation box below if you trust this server.";
        }
        return;
      }
    } else if (remoteWrap) {
      remoteWrap.hidden = true;
    }

    if (statusEl) statusEl.textContent = "Testing connection to " + checked.originUrl + "/api/tags…";

    try {
      const response = await global.fetch(checked.originUrl + "/api/tags", {
        method: "GET",
        redirect: "error",
      });
      if (!response.ok) {
        throw new Error("Server responded with HTTP " + response.status + ".");
      }
      const responseText = await response.text();
      if (responseText.length > MAX_TAGS_RESPONSE_CHARS) {
        throw new Error("Response exceeded maximum safe size.");
      }
      const data = JSON.parse(responseText);
      const models = Array.isArray(data && data.models)
        ? data.models
            .slice(0, 50)
            .map(function (m) {
              return m && m.name ? String(m.name) : "";
            })
            .filter(Boolean)
        : [];

      state.ollama.baseUrl = checked.originUrl;
      state.ollama.remoteConfirmed = checked.isRemote;
      state.ollama.models = models;
      const typedModel = modelInput ? modelInput.value.trim() : "";
      state.ollama.model = typedModel || models[0] || "llama3.2";
      state.ollama.enabled = true;

      if (discoveredSelect && discoveredWrap && models.length > 0) {
        discoveredSelect.textContent = "";
        models.forEach(function (name) {
          const opt = document.createElement("option");
          opt.value = name;
          opt.textContent = name;
          if (name === state.ollama.model) opt.selected = true;
          discoveredSelect.appendChild(opt);
        });
        discoveredWrap.hidden = false;
      }

      persistOllamaConfig();
      updateConnectionIndicators();
      if (statusEl) {
        statusEl.textContent =
          "Connected to Ollama (" +
          models.length +
          " model" +
          (models.length === 1 ? "" : "s") +
          " found). Future messages use " +
          state.ollama.model +
          ".";
      }
    } catch (err) {
      if (statusEl) {
        statusEl.textContent =
          "Could not connect to " +
          checked.originUrl +
          ": " +
          (err && err.message ? err.message : "Network/CORS error") +
          ". Start Ollama locally with OLLAMA_ORIGINS set for this origin, or keep using Sample mode.";
      }
    }
  }

  function handleClearDemoStorage() {
    abortLiveRequest();
    clearTimers();
    state.runToken += 1;
    state.ollama.enabled = false;
    state.ollama.remoteConfirmed = false;
    state.ollama.models = [];
    try {
      global.localStorage.removeItem(STORAGE_KEY_AI);
      global.localStorage.removeItem(STORAGE_KEY_THEME);
    } catch (_err) {
      // Ignore
    }
    applyTheme("dark", false);
    state.step = 0;
    state.running = false;
    state.paused = false;
    state.streamingMsg = null;
    state.messages = [];
    state.sourcesLoaded = 0;
    clearCitationHighlights();
    renderAllMessages();
    renderSources();
    updateProgressUI();
    updateConnectionIndicators();
    const statusEl = $("ollama-settings-status");
    if (statusEl) {
      statusEl.textContent = "Demo state and saved Ollama preferences cleared. Sample mode is active.";
    }
  }

  function bindDemoUI() {
    loadStoredState();
    renderSources();
    updateProgressUI();
    updateConnectionIndicators();

    document.querySelectorAll("[data-start-demo]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        startDemo({ scroll: btn.id !== "demo-play-btn" && btn.id !== "demo-empty-start-btn" });
      });
    });

    const pauseBtn = $("demo-pause-btn");
    if (pauseBtn) pauseBtn.addEventListener("click", pauseOrResumeDemo);

    const skipBtn = $("demo-skip-btn");
    if (skipBtn) skipBtn.addEventListener("click", skipStep);

    const restartBtn = $("demo-restart-btn");
    if (restartBtn) restartBtn.addEventListener("click", restartDemo);

    const stopBtn = $("demo-stop-btn");
    if (stopBtn) stopBtn.addEventListener("click", abortLiveRequest);

    document.querySelectorAll(".demo-prompt-chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        handleChipClick(chip.getAttribute("data-chip-id"));
      });
    });

    const chatForm = $("demo-chat-form");
    const chatInput = $("demo-chat-input");
    if (chatForm && chatInput) {
      chatInput.addEventListener("input", updateWhatWillBeSentPreview);
      chatInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          handleUserSubmit(chatInput.value);
          chatInput.value = "";
          updateWhatWillBeSentPreview();
        }
      });
      chatForm.addEventListener("submit", function (event) {
        event.preventDefault();
        handleUserSubmit(chatInput.value);
        chatInput.value = "";
        updateWhatWillBeSentPreview();
      });
    }

    const themeBtn = $("theme-toggle-btn");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        const current = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
        applyTheme(current === "light" ? "dark" : "light", true);
      });
    }

    [
      "connectionBadge",
      "open-ollama-settings-btn",
      "open-ollama-inline-btn",
      "demo-complete-settings-btn",
      "setup-open-settings-btn",
    ].forEach(function (id) {
      const el = $(id);
      if (el) el.addEventListener("click", openSettingsDialog);
    });

    const dialogEl = $("ollama-settings-dialog");
    const closeBtn = $("close-ollama-dialog-btn");
    if (closeBtn) closeBtn.addEventListener("click", closeSettingsDialog);
    if (dialogEl) {
      dialogEl.addEventListener("click", function (event) {
        if (event.target !== dialogEl) return;
        const rect = dialogEl.getBoundingClientRect();
        const inside =
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom;
        if (!inside) {
          closeSettingsDialog();
        }
      });
      dialogEl.addEventListener("cancel", function (event) {
        event.preventDefault();
        closeSettingsDialog();
      });
    }

    const settingsForm = $("ollama-settings-form");
    if (settingsForm) settingsForm.addEventListener("submit", handleConnectOllama);

    const urlInput = $("ollama-url-input");
    if (urlInput) {
      urlInput.addEventListener("input", function () {
        const remoteWrap = $("ollama-remote-confirm-wrap");
        if (!remoteWrap) return;
        try {
          remoteWrap.hidden = !validateOllamaUrl(urlInput.value).isRemote;
        } catch (_err) {
          remoteWrap.hidden = true;
        }
      });
    }

    const discoveredSelect = $("ollama-discovered-select");
    const modelInput = $("ollama-model-input");
    if (discoveredSelect && modelInput) {
      discoveredSelect.addEventListener("change", function () {
        modelInput.value = discoveredSelect.value;
      });
    }

    const useSampleBtn = $("use-sample-mode-btn");
    if (useSampleBtn) {
      useSampleBtn.addEventListener("click", function () {
        abortLiveRequest();
        state.ollama.enabled = false;
        persistOllamaConfig();
        updateConnectionIndicators();
        const statusEl = $("ollama-settings-status");
        if (statusEl) statusEl.textContent = "Switched to Sample mode. Zero requests leave your browser.";
      });
    }

    const clearBtn = $("clear-demo-storage-btn");
    if (clearBtn) clearBtn.addEventListener("click", handleClearDemoStorage);

    const checkHashAndStart = function (shouldScroll) {
      if (global.location.hash === "#demo") {
        startDemo({ scroll: shouldScroll });
      }
    };

    checkHashAndStart(true);
    global.addEventListener("hashchange", function () {
      if (global.location.hash === "#demo" && state.step === 0) {
        startDemo({ scroll: true });
      }
    });
  }

  global.startDemo = startDemo;
  PrismAI.demo = {
    startDemo: startDemo,
    pauseOrResumeDemo: pauseOrResumeDemo,
    skipStep: skipStep,
    restartDemo: restartDemo,
    handleChipClick: handleChipClick,
    openSettingsDialog: openSettingsDialog,
    validateOllamaUrl: validateOllamaUrl,
  };

  document.addEventListener("DOMContentLoaded", bindDemoUI);
})(window);
