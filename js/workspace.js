/**
 * ============================================================================
 * PRISM AI — WORKSPACE CONTROLLER (workspace.html)
 * ============================================================================
 */

(function (global) {
  "use strict";

  const PrismAI = (global.PrismAI = global.PrismAI || {});

  const GUEST_USER = {
    id: "guest_preview",
    name: "Guest Preview",
    email: "Local browser session",
    provider: "guest",
    initials: "GP",
    isGuest: true
  };

  const state = {
    user: null,
    workspace: null,
    isSending: false,
    notesOpen: global.innerWidth > 1080,
    apiModalTab: "chat", // "chat" | "studio"
    studioRightView: "pdf", // "pdf" | "refs"
    studioMobileTab: "editor", // "editor" | "preview" | "references"
    pendingStudioProposal: null,
    pendingStudioInstruction: "",
    feedbackTimer: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function persistWorkspace() {
    if (state.user && state.workspace) {
      PrismAI.mockDb.saveWorkspace(state.user, state.workspace);
    }
  }

  function showWorkspaceFeedback(message) {
    const feedback = $("workspace-feedback");
    if (!feedback) return;
    feedback.textContent = String(message || "");
    feedback.hidden = false;
    if (state.feedbackTimer) global.clearTimeout(state.feedbackTimer);
    state.feedbackTimer = global.setTimeout(function () {
      feedback.hidden = true;
      state.feedbackTimer = null;
    }, 3600);
  }

  function closeStudioProposal(message, restoreInstruction) {
    const modal = $("studio-proposal-modal");
    if (modal) modal.hidden = true;
    if (restoreInstruction && state.pendingStudioInstruction) {
      $("studio-ai-input").value = state.pendingStudioInstruction;
    }
    state.pendingStudioProposal = null;
    state.pendingStudioInstruction = "";
    if (message) showWorkspaceFeedback(message);
    $("studio-ai-input").focus();
  }

  function openStudioProposal(snippet, instruction) {
    const cleanSnippet = String(snippet || "").trim();
    if (!cleanSnippet) throw new Error("The provider returned an empty edit.");
    state.pendingStudioProposal = cleanSnippet;
    state.pendingStudioInstruction = instruction;
    $("studio-proposal-preview").textContent = cleanSnippet;
    $("studio-proposal-modal").hidden = false;
    $("apply-studio-proposal").focus();
  }

  function getActiveProject() {
    if (!state.workspace) return null;
    return (
      state.workspace.projects.find(function (p) {
        return p.id === state.workspace.activeProjectId;
      }) || state.workspace.projects[0]
    );
  }

  function getActiveConversation() {
    if (!state.workspace) return null;
    return (
      state.workspace.conversations.find(function (c) {
        return c.id === state.workspace.activeConversationId;
      }) || null
    );
  }

  /* ------------------------------------------------------------------------
     SEPARATE CHAT & STUDIO AI SETTINGS MODAL
     ------------------------------------------------------------------------ */

  function getCurrentAppAiSettings() {
    const config = PrismAI.api.getConfig();
    const isStudio = state.workspace && state.workspace.activeMode === "studio";
    return isStudio ? config.studioAI : config.chatAI;
  }

  function refreshApiStatusIndicators() {
    const aiSettings = getCurrentAppAiSettings();
    const isLive = aiSettings.mode !== "mock";

    const sidebarDot = $("sidebar-api-dot");
    const topbarPill = $("topbar-api-pill");
    const modelSelect = $("model-select");

    if (sidebarDot) {
      sidebarDot.classList.toggle("live", isLive);
    }

    if (topbarPill) {
      if (aiSettings.mode === "ollama") {
        topbarPill.textContent = "Ollama selected · " + (aiSettings.ollamaModel || "model not set");
        topbarPill.setAttribute("aria-label", "Ollama selected. A test request is needed to verify the connection.");
      } else if (aiSettings.mode === "cloud") {
        topbarPill.textContent = "Cloud selected · " + (aiSettings.cloudProvider || "BYOK");
        topbarPill.setAttribute("aria-label", "Cloud provider selected. A test request is needed to verify the connection.");
      } else {
        topbarPill.textContent = "Sample Mode";
        topbarPill.setAttribute("aria-label", "Sample Mode. No live AI model is connected.");
      }
    }

    if (modelSelect) {
      modelSelect.value =
        aiSettings.mode === "ollama"
          ? "ollama-local"
          : aiSettings.mode === "cloud"
          ? "cloud-byok"
          : "prism-sample-mode";
    }
  }

  function populateApiModalTab(targetTab) {
    state.apiModalTab = targetTab === "studio" ? "studio" : "chat";
    const config = PrismAI.api.getConfig();
    const settings = state.apiModalTab === "studio" ? config.studioAI : config.chatAI;

    document.querySelectorAll("[data-api-tab]").forEach(function (btn) {
      const selected = btn.dataset.apiTab === state.apiModalTab;
      btn.classList.toggle("active", selected);
      btn.setAttribute("aria-selected", String(selected));
      btn.tabIndex = selected ? 0 : -1;
    });

    $("api-target-label").textContent =
      state.apiModalTab === "studio" ? "Prism Studio" : "Prism Chat";
    $("api-app-mode").value = settings.mode || "mock";
    $("api-cloud-provider").value = settings.cloudProvider || "openai";
    $("api-ollama-url").value = settings.ollamaUrl || "";
    $("api-ollama-model").value = settings.ollamaModel || "";
    $("api-cloud-url").value = settings.cloudUrl || "";
    $("api-cloud-model").value = settings.cloudModel || "";
    $("api-cloud-key").value = settings.cloudApiKey || "";
  }

  function openApiModal(preferredTab) {
    const defaultTab =
      preferredTab ||
      (state.workspace && state.workspace.activeMode === "studio" ? "studio" : "chat");
    populateApiModalTab(defaultTab);
    $("api-modal").hidden = false;
  }

  function closeApiModal() {
    $("api-modal").hidden = true;
  }

  /* ------------------------------------------------------------------------
     MARKDOWN RENDERER
     ------------------------------------------------------------------------ */

  function formatInlineMarkdown(escapedLine) {
    return escapedLine
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>");
  }

  function renderMarkdownToHtml(rawText) {
    const text = String(rawText || "");
    const segments = text.split(/```/);
    let html = "";

    segments.forEach(function (segment, idx) {
      if (idx % 2 === 1) {
        const firstBreak = segment.indexOf("\n");
        const lang = firstBreak !== -1 ? segment.slice(0, firstBreak).trim() : "code";
        const codeContent = firstBreak !== -1 ? segment.slice(firstBreak + 1) : segment;
        const encoded = encodeURIComponent(codeContent);
        html +=
          '<div class="code-block-wrap">' +
          '<div class="code-block-bar"><span>' +
          escapeHtml(lang || "snippet") +
          '</span><button type="button" class="link-btn copy-code-btn" data-code="' +
          encoded +
          '">Copy</button></div>' +
          "<pre>" +
          escapeHtml(codeContent) +
          "</pre></div>";
        return;
      }

      const lines = segment.split(/\r?\n/);
      let inList = false;

      lines.forEach(function (line) {
        const trimmed = line.trim();
        if (!trimmed) {
          if (inList) {
            html += "</ul>";
            inList = false;
          }
          return;
        }

        if (/^###\s+/.test(trimmed)) {
          if (inList) {
            html += "</ul>";
            inList = false;
          }
          html += "<h4>" + formatInlineMarkdown(escapeHtml(trimmed.replace(/^###\s+/, ""))) + "</h4>";
        } else if (/^##\s+/.test(trimmed)) {
          if (inList) {
            html += "</ul>";
            inList = false;
          }
          html += "<h3>" + formatInlineMarkdown(escapeHtml(trimmed.replace(/^##\s+/, ""))) + "</h3>";
        } else if (/^>\s+/.test(trimmed)) {
          if (inList) {
            html += "</ul>";
            inList = false;
          }
          html += "<blockquote>" + formatInlineMarkdown(escapeHtml(trimmed.replace(/^>\s+/, ""))) + "</blockquote>";
        } else if (/^[-*]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
          if (!inList) {
            html += "<ul>";
            inList = true;
          }
          const itemText = trimmed.replace(/^[-*]\s+/, "").replace(/^\d+\.\s+/, "");
          html += "<li>" + formatInlineMarkdown(escapeHtml(itemText)) + "</li>";
        } else {
          if (inList) {
            html += "</ul>";
            inList = false;
          }
          html += "<p>" + formatInlineMarkdown(escapeHtml(trimmed)) + "</p>";
        }
      });

      if (inList) {
        html += "</ul>";
      }
    });

    return html;
  }

  /* ------------------------------------------------------------------------
     SIDEBAR, CHAT, NOTES & STUDIO RENDERING
     ------------------------------------------------------------------------ */

  function setMobileSidebarOpen(isOpen) {
    $("workspace-sidebar").classList.toggle("open", isOpen);
    $("sidebar-backdrop").hidden = !isOpen;
    $("open-sidebar-btn").setAttribute("aria-expanded", String(isOpen));
  }

  function renderUserCard() {
    if (!state.user) return;
    $("user-avatar-initials").textContent = state.user.initials;
    $("user-display-name").textContent = state.user.name;
    $("user-provider-badge").textContent = state.user.provider || "email";
    $("user-display-email").textContent = state.user.email;
    $("account-action-btn").title = state.user.isGuest ? "Sign In / Register" : "Sign out";
  }

  function renderSidebarLists() {
    const ws = state.workspace;
    const projectsEl = $("projects-list");
    projectsEl.innerHTML = "";

    ws.projects.forEach(function (project) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nav-item" + (project.id === ws.activeProjectId ? " active" : "");
      btn.innerHTML =
        '<span class="nav-item-text">' +
        escapeHtml(project.name) +
        '</span><span class="nav-item-tag">' +
        escapeHtml(project.tag) +
        "</span>";
      btn.addEventListener("click", function () {
        ws.activeProjectId = project.id;
        persistWorkspace();
        renderWorkspace();
        setMobileSidebarOpen(false);
      });
      projectsEl.appendChild(btn);
    });

    const convEl = $("conversations-list");
    convEl.innerHTML = "";

    ws.conversations.forEach(function (conv) {
      const row = document.createElement("div");
      row.className = "nav-item" + (conv.id === ws.activeConversationId ? " active" : "");

      const selectBtn = document.createElement("button");
      selectBtn.type = "button";
      selectBtn.className = "nav-item-text";
      selectBtn.style.cssText = "background:none;border:none;padding:0;text-align:left;cursor:pointer;";
      selectBtn.textContent = conv.title;
      selectBtn.addEventListener("click", function () {
        ws.activeConversationId = conv.id;
        ws.activeMode = "chat";
        persistWorkspace();
        renderWorkspace();
        setMobileSidebarOpen(false);
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "nav-delete-btn";
      delBtn.title = "Delete conversation";
      delBtn.textContent = "✕";
      delBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (!global.confirm("Delete this conversation from this browser? This cannot be undone.")) return;
        ws.conversations = ws.conversations.filter(function (c) {
          return c.id !== conv.id;
        });
        if (ws.activeConversationId === conv.id) {
          ws.activeConversationId = ws.conversations[0] ? ws.conversations[0].id : null;
        }
        persistWorkspace();
        renderWorkspace();
        showWorkspaceFeedback("Conversation deleted from this browser.");
      });

      row.appendChild(selectBtn);
      row.appendChild(delBtn);
      convEl.appendChild(row);
    });
  }

  function renderNotesDrawer() {
    const project = getActiveProject();
    const drawer = $("notes-drawer");
    drawer.hidden = !state.notesOpen;
    $("toggle-notes-btn").setAttribute("aria-expanded", String(state.notesOpen));
    if (!project) return;

    $("notes-project-title").textContent = project.name;
    $("notes-textarea").value = state.workspace.notesByProject[project.id] || "";
    const chatSettings = PrismAI.api.getConfig().chatAI;
    $("sample-sources-box").hidden = chatSettings.mode !== "mock";
  }

  function renderChatView() {
    const project = getActiveProject();
    const conv = getActiveConversation();
    const hasMessages = Boolean(conv && conv.messages && conv.messages.length > 0);

    $("chat-welcome").hidden = hasMessages;
    const feed = $("messages-feed");
    feed.innerHTML = "";

    if (project) {
      $("composer-project-chip").textContent = "Project: " + project.name;
    }

    if (!hasMessages) {
      renderNotesDrawer();
      return;
    }

    conv.messages.forEach(function (msg) {
      const row = document.createElement("article");
      row.className = "message-row " + (msg.role === "user" ? "user" : "assistant");

      const bubble = document.createElement("div");
      bubble.className = "message-bubble";

      const authorName = msg.role === "user" ? (state.user && state.user.name) || "You" : "Prism Chat";
      const headerHtml =
        '<div class="message-header">' +
        '<span class="message-author">' +
        escapeHtml(authorName) +
        "</span>" +
        "<span>" +
        escapeHtml(msg.timestamp || "") +
        "</span>" +
        "</div>";

      const bodyHtml =
        '<div class="message-body">' +
        (msg.role === "user"
          ? "<p>" + escapeHtml(msg.content).replace(/\n/g, "<br>") + "</p>"
          : renderMarkdownToHtml(msg.content)) +
        "</div>";

      bubble.innerHTML = headerHtml + bodyHtml;

      if (msg.role === "assistant") {
        const actions = document.createElement("div");
        actions.className = "message-actions";

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "msg-action-btn";
        copyBtn.textContent = "Copy";
        copyBtn.addEventListener("click", function () {
          copyToClipboard(msg.content, copyBtn, "Copied");
        });

        const notesBtn = document.createElement("button");
        notesBtn.type = "button";
        notesBtn.className = "msg-action-btn";
        notesBtn.textContent = "+ Add to Notes";
        notesBtn.addEventListener("click", function () {
          const activeProj = getActiveProject();
          if (!activeProj) return;
          const existing = state.workspace.notesByProject[activeProj.id] || "";
          state.workspace.notesByProject[activeProj.id] =
            existing + (existing ? "\n\n" : "") + msg.content + "\n";
          state.notesOpen = true;
          persistWorkspace();
          renderNotesDrawer();
          showWorkspaceFeedback("Added the Prism Chat response to project notes.");
        });

        const studioBtn = document.createElement("button");
        studioBtn.type = "button";
        studioBtn.className = "msg-action-btn";
        studioBtn.textContent = "Send to Studio";
        studioBtn.addEventListener("click", function () {
          if (!global.confirm("Append this response to the end of the current Prism Studio document? Your existing document will be preserved.")) return;
          state.workspace.studioDocument.latexBody +=
            "\n\n% Imported from Prism Chat\n" +
            msg.content.replace(/```latex\n?/g, "").replace(/```/g, "");
          state.workspace.activeMode = "studio";
          persistWorkspace();
          renderWorkspace();
          showWorkspaceFeedback("The response was appended to your Prism Studio document.");
        });

        actions.appendChild(copyBtn);
        actions.appendChild(notesBtn);
        actions.appendChild(studioBtn);
        bubble.appendChild(actions);
      }

      row.appendChild(bubble);
      feed.appendChild(row);
    });

    const scrollArea = $("chat-scroll-area");
    scrollArea.scrollTop = scrollArea.scrollHeight;
    renderNotesDrawer();
  }

  /* ------------------------------------------------------------------------
     PRISM STUDIO (LATEX, BIBTEX & TECTONIC/PDF WORKFLOW)
     ------------------------------------------------------------------------ */

  function renderLatexPreview() {
    const doc = state.workspace.studioDocument;
    const refs = doc.references || [];
    const refIndexMap = {};
    refs.forEach(function (r, i) {
      refIndexMap[r.key] = i + 1;
    });

    let safeBody = escapeHtml(doc.latexBody || "");
    safeBody = safeBody
      .replace(/\\section\{([^}]+)\}/g, '<h3 class="pdf-sheet-section">$1</h3>')
      .replace(/\\subsection\{([^}]+)\}/g, '<h4 class="pdf-sheet-subsection">$1</h4>')
      .replace(/\\textbf\{([^}]+)\}/g, "<strong>$1</strong>")
      .replace(/\\textit\{([^}]+)\}/g, "<em>$1</em>")
      .replace(/\\texttt\{([^}]+)\}/g, "<code>$1</code>")
      .replace(/\\begin\{equation\}([\s\S]*?)\\end\{equation\}/g, function (_m, eq) {
        return '<div class="pdf-equation-box">' + eq.trim().replace(/\n{2,}/g, " ") + "</div>";
      })
      .replace(/\\cite\{([^}]+)\}/g, function (_m, key) {
        const num = refIndexMap[key.trim()];
        return '<span class="pdf-cite-chip">[' + (num || escapeHtml(key.trim())) + "]</span>";
      });

    const paragraphs = safeBody
      .split(/\n{2,}/)
      .map(function (block) {
        const trimmed = block.trim();
        if (!trimmed) return "";
        if (
          trimmed.startsWith("<h3") ||
          trimmed.startsWith("<h4") ||
          trimmed.startsWith("<div")
        ) {
          return trimmed;
        }
        return "<p>" + trimmed.replace(/\n/g, " ") + "</p>";
      })
      .join("");

    let bibHtml = "";
    if (refs.length > 0) {
      bibHtml = '<h3 class="pdf-sheet-section">References</h3><ol>';
      refs.forEach(function (r) {
        bibHtml +=
          "<li><strong>" +
          escapeHtml(r.authors) +
          "</strong> (" +
          escapeHtml(r.year) +
          "). <em>" +
          escapeHtml(r.title) +
          "</em>. " +
          escapeHtml(r.venue || "") +
          " <code>" +
          escapeHtml(r.key) +
          "</code></li>";
      });
      bibHtml += "</ol>";
    }

    $("studio-pdf-preview").innerHTML =
      '<h2 class="pdf-sheet-title">' +
      escapeHtml(doc.title || "Untitled Manuscript") +
      "</h2>" +
      '<p class="pdf-sheet-author">' +
      escapeHtml(doc.author || "Prism Researcher") +
      "</p>" +
      '<div class="pdf-sheet-abstract"><strong>Abstract.</strong> ' +
      escapeHtml(doc.abstract || "") +
      "</div>" +
      paragraphs +
      bibHtml;
  }

  function renderReferencesList() {
    const refs = state.workspace.studioDocument.references || [];
    $("ref-count-badge").textContent = String(refs.length);
    const list = $("references-list");
    list.innerHTML = "";

    refs.forEach(function (ref) {
      const item = document.createElement("div");
      item.className = "ref-item";

      const meta = document.createElement("div");
      meta.className = "ref-item-meta";
      meta.innerHTML =
        "<strong>" +
        escapeHtml(ref.title) +
        "</strong>" +
        escapeHtml(ref.authors) +
        " (" +
        escapeHtml(ref.year) +
        ") · <code>\\cite{" +
        escapeHtml(ref.key) +
        "}</code>";

      const btns = document.createElement("div");
      btns.style.cssText = "display:flex;gap:6px;flex-shrink:0;";

      const citeBtn = document.createElement("button");
      citeBtn.type = "button";
      citeBtn.className = "btn-outline btn-xs";
      citeBtn.textContent = "Insert";
      citeBtn.addEventListener("click", function () {
        insertAtStudioCursor(" \\cite{" + ref.key + "}");
        showWorkspaceFeedback("Citation inserted at the editor cursor.");
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "icon-btn";
      delBtn.title = "Remove reference";
      delBtn.textContent = "✕";
      delBtn.addEventListener("click", function () {
        if (!global.confirm("Remove this BibTeX reference from the project? Existing citation text in the document will not be changed.")) return;
        state.workspace.studioDocument.references = refs.filter(function (r) {
          return r.id !== ref.id;
        });
        persistWorkspace();
        renderReferencesList();
        renderLatexPreview();
        showWorkspaceFeedback("BibTeX reference removed. Existing citation text was left unchanged.");
      });

      btns.appendChild(citeBtn);
      btns.appendChild(delBtn);
      item.appendChild(meta);
      item.appendChild(btns);
      list.appendChild(item);
    });
  }

  function syncStudioMobilePanes() {
    const editorPane = document.querySelector(".studio-editor-pane");
    const previewPane = document.querySelector(".studio-preview-pane");

    document.querySelectorAll(".studio-mob-tab").forEach(function (tabBtn) {
      const selected = tabBtn.dataset.studioTab === state.studioMobileTab;
      tabBtn.classList.toggle("active", selected);
      tabBtn.setAttribute("aria-selected", String(selected));
      tabBtn.tabIndex = selected ? 0 : -1;
    });

    if (global.innerWidth <= 960) {
      editorPane.classList.toggle("mobile-active", state.studioMobileTab === "editor");
      previewPane.classList.toggle("mobile-active", state.studioMobileTab !== "editor");
      const showRefs = state.studioMobileTab === "references";
      $("studio-pdf-preview").hidden = showRefs;
      $("studio-references-panel").hidden = !showRefs;
    } else {
      editorPane.classList.add("mobile-active");
      previewPane.classList.add("mobile-active");
      $("studio-pdf-preview").hidden = state.studioRightView !== "pdf";
      $("studio-references-panel").hidden = state.studioRightView !== "refs";
    }

    document.querySelectorAll(".right-tab").forEach(function (btn) {
      const selected = btn.dataset.rightView === state.studioRightView;
      btn.classList.toggle("active", selected);
      btn.setAttribute("aria-selected", String(selected));
      btn.tabIndex = selected ? 0 : -1;
    });
  }

  function renderStudioView() {
    const doc = state.workspace.studioDocument;
    $("studio-doc-title").value = doc.title || "";
    $("studio-doc-author").value = doc.author || "";
    $("studio-doc-abstract").value = doc.abstract || "";
    $("studio-latex-editor").value = doc.latexBody || "";

    renderReferencesList();
    renderLatexPreview();
    syncStudioMobilePanes();
  }

  function insertAtStudioCursor(snippet) {
    const editor = $("studio-latex-editor");
    const start = editor.selectionStart || editor.value.length;
    const end = editor.selectionEnd || editor.value.length;
    editor.value = editor.value.slice(0, start) + snippet + editor.value.slice(end);
    state.workspace.studioDocument.latexBody = editor.value;
    persistWorkspace();
    renderLatexPreview();
    editor.focus();
  }

  function renderWorkspace() {
    const ws = state.workspace;
    const isStudio = ws.activeMode === "studio";
    const activeProject = getActiveProject();

    renderUserCard();
    renderSidebarLists();
    refreshApiStatusIndicators();

    $("mode-chat-btn").classList.toggle("active", !isStudio);
    $("mode-studio-btn").classList.toggle("active", isStudio);
    $("mode-chat-btn").setAttribute("aria-pressed", String(!isStudio));
    $("mode-studio-btn").setAttribute("aria-pressed", String(isStudio));
    $("chat-mode-panel").hidden = isStudio;
    $("studio-mode-panel").hidden = !isStudio;
    $("toggle-notes-btn").hidden = isStudio;

    $("topbar-breadcrumb").textContent =
      "Prism / " + (isStudio ? "Prism Studio" : (activeProject && activeProject.name) || "Prism Chat");

    if (isStudio) {
      renderStudioView();
    } else {
      renderChatView();
    }
  }

  /* ------------------------------------------------------------------------
     CLIPBOARD, EXPORTS & CHAT MESSAGING
     ------------------------------------------------------------------------ */

  function copyToClipboard(text, btn, doneLabel) {
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      showWorkspaceFeedback("Clipboard access is unavailable. Select and copy the text manually.");
      return;
    }
    navigator.clipboard.writeText(text).then(function () {
      if (btn) {
        const prev = btn.textContent;
        btn.textContent = doneLabel || "Copied";
        setTimeout(function () {
          btn.textContent = prev;
        }, 1200);
      }
      showWorkspaceFeedback("Copied to clipboard.");
    }).catch(function () {
      showWorkspaceFeedback("Could not copy automatically. Select and copy the text manually.");
    });
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    global.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function createNewConversation() {
    const project = getActiveProject();
    const newConv = {
      id: "conv_" + Date.now(),
      projectId: project ? project.id : "proj_optics",
      title: "New Research Thread",
      updatedAt: "Just now",
      messages: []
    };
    state.workspace.conversations.unshift(newConv);
    state.workspace.activeConversationId = newConv.id;
    state.workspace.activeMode = "chat";
    persistWorkspace();
    renderWorkspace();
    setMobileSidebarOpen(false);
    $("chat-input").focus();
  }

  async function handleSendChatMessage(promptOverride) {
    if (state.isSending) return;
    const input = $("chat-input");
    const text = (promptOverride !== undefined ? promptOverride : input.value).trim();
    if (!text) return;

    let conv = getActiveConversation();
    if (!conv) {
      createNewConversation();
      conv = getActiveConversation();
    }

    if (conv.messages.length === 0) {
      conv.title = text.length > 44 ? text.slice(0, 44) + "..." : text;
    }

    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    conv.messages.push({
      id: "msg_" + Date.now(),
      role: "user",
      timestamp: nowTime,
      content: text
    });

    if (promptOverride === undefined) {
      input.value = "";
      input.style.height = "auto";
    }

    state.isSending = true;
    $("send-chat-btn").disabled = true;
    $("send-chat-btn").textContent = "Thinking...";
    persistWorkspace();
    renderSidebarLists();
    renderChatView();

    try {
      const project = getActiveProject();
      const chatAi = PrismAI.api.getConfig().chatAI;
      const modelLabel =
        chatAi.mode === "ollama"
          ? chatAi.ollamaModel
          : chatAi.mode === "cloud"
          ? chatAi.cloudModel
          : "sample-preview";

      const result = await PrismAI.ai.generateChatReply({
        messages: conv.messages,
        model: modelLabel,
        projectName: project ? project.name : "Workspace"
      });

      conv.messages.push({
        id: "msg_" + (Date.now() + 1),
        role: "assistant",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        content: result.text
      });
    } catch (err) {
      conv.messages.push({
        id: "msg_" + (Date.now() + 1),
        role: "assistant",
        timestamp: nowTime,
        content:
          "**Connection Error:** " +
          err.message +
          "\n\nCheck your local Ollama server or Cloud API settings in **API Connections** (`js/api-connections.js`)."
      });
    } finally {
      state.isSending = false;
      $("send-chat-btn").disabled = false;
      $("send-chat-btn").textContent = "Send ↑";
      persistWorkspace();
      renderChatView();
    }
  }

  /* ------------------------------------------------------------------------
     EVENT BINDINGS & BOOTSTRAP
     ------------------------------------------------------------------------ */

  function bindEvents() {
    $("open-api-modal-btn").addEventListener("click", function () {
      openApiModal();
    });
    $("topbar-api-pill").addEventListener("click", function () {
      openApiModal();
    });
    $("close-api-modal").addEventListener("click", closeApiModal);

    $("api-modal").addEventListener("click", function (e) {
      if (e.target === $("api-modal")) {
        closeApiModal();
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !$("api-modal").hidden) closeApiModal();
    });

    document.querySelectorAll("[data-api-tab]").forEach(function (tabBtn) {
      tabBtn.addEventListener("click", function () {
        populateApiModalTab(tabBtn.dataset.apiTab);
      });
    });

    $("api-runtime-form").addEventListener("submit", function (e) {
      e.preventDefault();
      const payload = {
        mode: $("api-app-mode").value,
        cloudProvider: $("api-cloud-provider").value,
        ollamaUrl: $("api-ollama-url").value.trim(),
        ollamaModel: $("api-ollama-model").value.trim(),
        cloudUrl: $("api-cloud-url").value.trim(),
        cloudModel: $("api-cloud-model").value.trim(),
        cloudApiKey: $("api-cloud-key").value.trim()
      };

      if (state.apiModalTab === "studio") {
        PrismAI.api.saveRuntimeOverrides({ studioAI: payload });
      } else {
        PrismAI.api.saveRuntimeOverrides({ chatAI: payload });
      }

      refreshApiStatusIndicators();
      renderNotesDrawer();
      closeApiModal();
      showWorkspaceFeedback("AI settings saved for " + (state.apiModalTab === "studio" ? "Prism Studio." : "Prism Chat."));
    });

    $("reset-api-btn").addEventListener("click", function () {
      PrismAI.api.clearRuntimeOverrides();
      populateApiModalTab(state.apiModalTab);
      refreshApiStatusIndicators();
      renderNotesDrawer();
    });

    $("model-select").addEventListener("change", function (e) {
      const val = e.target.value;
      const isStudio = state.workspace.activeMode === "studio";
      const targetMode = val === "ollama-local" ? "ollama" : val === "cloud-byok" ? "cloud" : "mock";
      const existing = isStudio ? PrismAI.api.getConfig().studioAI : PrismAI.api.getConfig().chatAI;
      const updated = Object.assign({}, existing, { mode: targetMode });

      if (isStudio) {
        PrismAI.api.saveRuntimeOverrides({ studioAI: updated });
      } else {
        PrismAI.api.saveRuntimeOverrides({ chatAI: updated });
      }

      refreshApiStatusIndicators();
      renderNotesDrawer();

      showWorkspaceFeedback(
        targetMode === "mock"
          ? "Sample Mode selected. No live AI model will be called."
          : "Provider selected. Send a safe test prompt to check the connection."
      );
      if (targetMode === "cloud" && !updated.cloudApiKey) {
        openApiModal(isStudio ? "studio" : "chat");
      }
    });

    // Sidebar & Navigation
    $("open-sidebar-btn").addEventListener("click", function () {
      setMobileSidebarOpen(true);
    });
    $("close-sidebar-btn").addEventListener("click", function () {
      setMobileSidebarOpen(false);
    });
    $("sidebar-backdrop").addEventListener("click", function () {
      setMobileSidebarOpen(false);
    });

    $("new-chat-btn").addEventListener("click", createNewConversation);

    $("mode-chat-btn").addEventListener("click", function () {
      state.workspace.activeMode = "chat";
      persistWorkspace();
      renderWorkspace();
      setMobileSidebarOpen(false);
    });

    $("mode-studio-btn").addEventListener("click", function () {
      state.workspace.activeMode = "studio";
      persistWorkspace();
      renderWorkspace();
      setMobileSidebarOpen(false);
    });

    $("add-project-btn").addEventListener("click", function () {
      const name = global.prompt("Enter a new Prism project name:");
      if (!name || !name.trim()) return;
      const cleanName = name.trim();
      const id = "proj_" + Date.now();
      state.workspace.projects.push({ id: id, name: cleanName, tag: "PROJECT" });
      state.workspace.notesByProject[id] = "# " + cleanName + "\n\n";
      state.workspace.activeProjectId = id;
      persistWorkspace();
      renderWorkspace();
    });

    $("account-action-btn").addEventListener("click", function () {
      if (state.user && !state.user.isGuest) {
        PrismAI.auth.signOut();
      }
      global.location.href = "login.html";
    });

    // Chat Starters & Form
    document.querySelectorAll(".starter-card").forEach(function (card) {
      card.addEventListener("click", function () {
        handleSendChatMessage(card.dataset.prompt);
      });
    });

    const chatInput = $("chat-input");
    chatInput.addEventListener("input", function () {
      const lineCount = String(chatInput.value || "").split("\n").length;
      chatInput.rows = Math.max(1, Math.min(lineCount, 6));
    });

    chatInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSendChatMessage();
      }
    });

    $("chat-form").addEventListener("submit", function (e) {
      e.preventDefault();
      handleSendChatMessage();
    });

    $("messages-feed").addEventListener("click", function (e) {
      const btn = e.target.closest(".copy-code-btn");
      if (!btn) return;
      copyToClipboard(decodeURIComponent(btn.dataset.code || ""), btn, "Copied");
    });

    // Notes Drawer
    $("toggle-notes-btn").addEventListener("click", function () {
      state.notesOpen = !state.notesOpen;
      renderNotesDrawer();
      showWorkspaceFeedback(state.notesOpen ? "Project notes opened." : "Project notes closed.");
    });

    $("close-notes-btn").addEventListener("click", function () {
      state.notesOpen = false;
      renderNotesDrawer();
    });

    $("notes-textarea").addEventListener("input", function (e) {
      const project = getActiveProject();
      if (!project) return;
      state.workspace.notesByProject[project.id] = e.target.value;
      persistWorkspace();
    });

    $("download-md-btn").addEventListener("click", function () {
      const project = getActiveProject();
      const title = (project ? project.name : "prism-notes")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-");
      downloadFile(title + ".md", $("notes-textarea").value, "text/markdown;charset=utf-8");
    });

    // Prism Studio Controls
    ["studio-doc-title", "studio-doc-author", "studio-doc-abstract", "studio-latex-editor"].forEach(
      function (fieldId) {
        $(fieldId).addEventListener("input", function () {
          const doc = state.workspace.studioDocument;
          doc.title = $("studio-doc-title").value;
          doc.author = $("studio-doc-author").value;
          doc.abstract = $("studio-doc-abstract").value;
          doc.latexBody = $("studio-latex-editor").value;
          persistWorkspace();
          renderLatexPreview();
        });
      }
    );

    document.querySelectorAll("[data-snippet]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const type = btn.dataset.snippet;
        if (type === "section") {
          insertAtStudioCursor("\n\n\\section{New Section}\nDraft your analysis here.\n");
        } else if (type === "equation") {
          insertAtStudioCursor("\n\n\\begin{equation}\nE = mc^2\n\\end{equation}\n");
        } else if (type === "cite") {
          const firstRef = state.workspace.studioDocument.references[0];
          insertAtStudioCursor(" \\cite{" + (firstRef ? firstRef.key : "prism2026") + "}");
        }
      });
    });

    $("studio-ai-form").addEventListener("submit", async function (e) {
      e.preventDefault();
      const input = $("studio-ai-input");
      const instruction = input.value.trim();
      if (!instruction) return;

      const btn = $("studio-ai-btn");
      btn.disabled = true;
      btn.textContent = "Generating proposal...";

      try {
        const studioAi = PrismAI.api.getConfig().studioAI;
        const res = await PrismAI.ai.generateStudioAssist({
          instruction: instruction,
          documentTitle: state.workspace.studioDocument.title,
          latexBody: state.workspace.studioDocument.latexBody,
          model: studioAi.mode === "ollama" ? studioAi.ollamaModel : studioAi.cloudModel
        });
        openStudioProposal(res && res.snippet, instruction);
      } catch (err) {
        showWorkspaceFeedback("Studio could not create a proposal: " + (err.message || "Unknown error."));
      } finally {
        btn.disabled = false;
        btn.textContent = "Propose Edit";
      }
    });

    $("apply-studio-proposal").addEventListener("click", function () {
      if (!state.pendingStudioProposal) return;
      const existing = state.workspace.studioDocument.latexBody || "";
      state.workspace.studioDocument.latexBody =
        existing.replace(/\s*$/, "") + "\n\n" + state.pendingStudioProposal + "\n";
      state.pendingStudioProposal = null;
      state.pendingStudioInstruction = "";
      $("studio-proposal-modal").hidden = true;
      $("studio-ai-input").value = "";
      persistWorkspace();
      renderStudioView();
      showWorkspaceFeedback("Proposed LaTeX edit applied to your document.");
      $("studio-ai-input").focus();
    });

    $("discard-studio-proposal").addEventListener("click", function () {
      closeStudioProposal("Proposal discarded. Your document was not changed.", true);
    });

    $("close-studio-proposal").addEventListener("click", function () {
      closeStudioProposal("Proposal closed. Your document was not changed.", true);
    });

    $("studio-proposal-modal").addEventListener("click", function (event) {
      if (event.target === $("studio-proposal-modal")) {
        closeStudioProposal("Proposal closed. Your document was not changed.", true);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && state.pendingStudioProposal) {
        closeStudioProposal("Proposal discarded. Your document was not changed.", true);
      }
    });

    document.querySelectorAll(".right-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        state.studioRightView = tab.dataset.rightView;
        syncStudioMobilePanes();
      });
    });

    document.querySelectorAll(".studio-mob-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        state.studioMobileTab = tab.dataset.studioTab;
        syncStudioMobilePanes();
      });
    });

    $("add-ref-form").addEventListener("submit", function (e) {
      e.preventDefault();
      const ref = {
        id: "ref_" + Date.now(),
        key: $("ref-key").value.trim().replace(/\s+/g, ""),
        authors: $("ref-authors").value.trim(),
        year: $("ref-year").value.trim(),
        title: $("ref-title").value.trim(),
        venue: "Added in Prism Studio"
      };
      if (!ref.key || !ref.title) return;
      if (state.workspace.studioDocument.references.some(function (item) { return item.key.toLowerCase() === ref.key.toLowerCase(); })) {
        showWorkspaceFeedback("That BibTeX cite key already exists. Choose a unique key.");
        $("ref-key").focus();
        return;
      }
      state.workspace.studioDocument.references.push(ref);
      $("add-ref-form").reset();
      persistWorkspace();
      renderReferencesList();
      renderLatexPreview();
      showWorkspaceFeedback("BibTeX reference added.");
    });

    $("export-tex-btn").addEventListener("click", function () {
      const doc = state.workspace.studioDocument;
      const tex =
        "\\documentclass{article}\n" +
        "\\usepackage{amsmath,amssymb}\n" +
        "\\title{" +
        (doc.title || "Prism Studio Document") +
        "}\n" +
        "\\author{" +
        (doc.author || "Prism Researcher") +
        "}\n" +
        "\\begin{document}\n" +
        "\\maketitle\n" +
        "\\begin{abstract}\n" +
        (doc.abstract || "") +
        "\n\\end{abstract}\n\n" +
        (doc.latexBody || "") +
        "\n\\end{document}\n";

      const slug = (doc.title || "prism-manuscript").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      downloadFile(slug + ".tex", tex, "application/x-tex;charset=utf-8");
      showWorkspaceFeedback("LaTeX source exported.");
    });

    $("print-pdf-btn").addEventListener("click", function () {
      state.studioRightView = "pdf";
      state.studioMobileTab = "preview";
      syncStudioMobilePanes();
      global.print();
      showWorkspaceFeedback("Use your browser's print dialog to save this preview as PDF. Tectonic compilation is a Windows-app feature.");
    });

    let lastIsMobile = global.innerWidth <= 960;
    global.addEventListener("resize", function () {
      const nowMobile = global.innerWidth <= 960;
      if (nowMobile && !lastIsMobile && state.notesOpen) {
        state.notesOpen = false;
        renderNotesDrawer();
      }
      lastIsMobile = nowMobile;
      syncStudioMobilePanes();
    });
  }

  function initWorkspace() {
    bindEvents();

    const sessionUser = PrismAI.auth.getCurrentUser();
    state.user = sessionUser || GUEST_USER;
    state.workspace = PrismAI.mockDb.loadWorkspace(state.user);

    const params = new URLSearchParams(global.location.search || "");
    const requestedMode = params.get("mode");
    if (requestedMode === "studio" || requestedMode === "chat") {
      state.workspace.activeMode = requestedMode;
      persistWorkspace();
    }

    renderWorkspace();
  }

  document.addEventListener("DOMContentLoaded", initWorkspace);
})(window);
