/**
 * ============================================================================
 * PRISM AI — AI COMPLETION & STUDIO WRITING SERVICE
 * ============================================================================
 *
 * Routes requests through js/api-connections.js using separate AI settings
 * for Prism Chat and Prism Studio. When the active app's AI mode is "mock",
 * generates clearly labeled sample responses so the browser workspace works
 * before Ollama or a Cloud API key is configured.
 */

(function (global) {
  "use strict";

  const PrismAI = (global.PrismAI = global.PrismAI || {});

  function buildMockChatResponse(userText, modelName, projectName) {
    const lower = String(userText || "").toLowerCase();
    const topic = String(userText || "").trim() || "your research question";

    if (lower.indexOf("latex") !== -1 || lower.indexOf("equation") !== -1 || lower.indexOf("paper") !== -1) {
      return (
        "### Sample Response · Prism Chat (`" +
        modelName +
        "`)\n\n" +
        "Here is a LaTeX-ready draft tailored for **" +
        projectName +
        "**:\n\n" +
        "```latex\n" +
        "\\section{Analysis: " +
        topic.slice(0, 48).replace(/[{}\\]/g, "") +
        "}\n" +
        "Building on prior work \\cite{prism2026}, we formalize the relationship between structured notes and manuscript synthesis:\n\n" +
        "\\begin{equation}\n" +
        "\\mathcal{Q}(x) = \\sum_{i=1}^{n} w_i \\cdot \\phi_i(x) + \\varepsilon\n" +
        "\\end{equation}\n" +
        "```\n\n" +
        "> *Sample response (fictional reference card `prism2026`). Verify claims against original sources or connect local Ollama in API Connections.*"
      );
    }

    if (lower.indexOf("ollama") !== -1 || lower.indexOf("api") !== -1 || lower.indexOf("setup") !== -1) {
      return (
        "### Connecting Ollama or Cloud AI\n\n" +
        "Prism Chat and Prism Studio keep **separate AI settings**, just like the Windows release:\n\n" +
        "1. **Local AI with Ollama**: Set mode to **Local Ollama** (`http://localhost:11434/api/chat`) and pick a model installed on your machine (e.g. `llama3.2`).\n" +
        "2. **Cloud BYOK**: Set mode to **Cloud API** and provide your own key for **Google Gemini**, **Anthropic**, or **OpenAI** (or edit `js/api-connections.js`).\n\n" +
        "> *Sample response — click **API Connections** in the sidebar to configure Prism Chat and Prism Studio independently.*"
      );
    }

    if (lower.indexOf("markdown") !== -1 || lower.indexOf("note") !== -1 || lower.indexOf("outline") !== -1) {
      return (
        "### Sample Markdown Outline · **" +
        projectName +
        "**\n\n" +
        "- **Core Question**: Clarify the scope of *" +
        topic.slice(0, 72) +
        "*.\n" +
        "- **Source Material & Notes**:\n" +
        "  - Primary definitions and assumptions\n" +
        "  - Open contradictions to verify against original papers\n" +
        "- **Next Step**: Click **+ Add to Notes** or send prose directly to **Prism Studio** for LaTeX & Tectonic PDF compilation.\n\n" +
        "> *Sample response — no web search or live citation verification is active in sample mode.*"
      );
    }

    return (
      "### Sample Research Synthesis · **" +
      projectName +
      "**\n\n" +
      "1. **Framing**: Break *" +
      topic.slice(0, 88) +
      "* into testable sub-questions.\n" +
      "2. **Organize in Markdown**: Save verified definitions and source summaries inside your project **Markdown Notes**.\n" +
      "3. **Draft in Prism Studio**: Promote sections into LaTeX papers or presentations and compile PDFs with Tectonic.\n\n" +
      "> *Sample response (Mock Mode). Connect local Ollama or your own Cloud API key inside **API Connections** or `js/api-connections.js`.*"
    );
  }

  function buildMockStudioDraft(instruction, currentTitle) {
    const cleanTopic = String(instruction || "").trim() || "Extended Discussion";
    return (
      "\n\n% Sample AI-proposed edit (review carefully before accepting)\n" +
      "\\subsection{" +
      cleanTopic.slice(0, 52).replace(/[{}\\]/g, "") +
      "}\n" +
      "Expanding on \\textit{" +
      (currentTitle || "this manuscript").replace(/[{}\\]/g, "") +
      "}, this draft block demonstrates structured LaTeX composition ready for BibTeX citation \\cite{prism2026} and Tectonic PDF compilation."
    );
  }

  async function generateChatReply(options) {
    const messages = options.messages || [];
    const model = options.model || "prism-chat-sample";
    const projectName = options.projectName || "Workspace";

    const liveResult = await PrismAI.api.sendChatCompletion({
      workspaceMode: "chat",
      model: model,
      messages: messages
    });

    if (liveResult.usedLiveApi) {
      return {
        text: liveResult.content,
        source: liveResult.mode
      };
    }

    await new Promise(function (resolve) {
      setTimeout(resolve, 420);
    });

    const lastUserMessage = messages
      .slice()
      .reverse()
      .find(function (m) {
        return m.role === "user";
      });

    return {
      text: buildMockChatResponse(
        lastUserMessage ? lastUserMessage.content : "",
        model,
        projectName
      ),
      source: "mock"
    };
  }

  async function generateStudioAssist(options) {
    const instruction = options.instruction || "";
    const documentTitle = options.documentTitle || "";
    const latexBody = options.latexBody || "";
    const model = options.model || "prism-studio-sample";

    const liveResult = await PrismAI.api.sendChatCompletion({
      workspaceMode: "studio",
      model: model,
      messages: [
        {
          role: "user",
          content:
            "Document title: " +
            documentTitle +
            "\n\nCurrent LaTeX snippet:\n" +
            latexBody.slice(-1200) +
            "\n\nTask: " +
            instruction +
            "\nReturn valid LaTeX prose/equations only."
        }
      ]
    });

    if (liveResult.usedLiveApi) {
      return {
        snippet: "\n\n" + liveResult.content,
        source: liveResult.mode
      };
    }

    await new Promise(function (resolve) {
      setTimeout(resolve, 380);
    });

    return {
      snippet: buildMockStudioDraft(instruction, documentTitle),
      source: "mock"
    };
  }

  PrismAI.ai = {
    generateChatReply: generateChatReply,
    generateStudioAssist: generateStudioAssist
  };
})(window);
