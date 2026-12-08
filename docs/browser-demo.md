# Prism AI browser workspace

[Documentation home](README.md) · [Installation](installation.md) · [Ollama setup](local-models.md) · [Security remediation record](SECURITY_REMEDIATION_2026-11-30.md)

Open the [Prism AI interactive browser demo](https://prismai-labs.github.io/Prism-Ai/browser-demo.html#demo). The main site homepage is at [Prism AI](https://prismai-labs.github.io/Prism-Ai/). It runs as a static GitHub Pages site and does not require a Prism account or a download.

## Visual design and motion

The browser workspace uses the Prism faceted mark in the sidebar, header, and browser tab. The interface uses layered surfaces, a restrained lavender and cyan ambient glow, responsive hover and focus feedback, and short view and message entrance transitions. Motion is CSS-only and automatically reduces when the operating system requests reduced motion. No animation library or remote asset dependency is added.

## What opens first

The workspace starts on a sample project with one short scripted exchange, so the conversation is populated on a first visit. Every answer that comes from a fixed string is labelled **Sample response** and says that no model was called and no sources were searched. Four example prompts each have their own labelled answer, shown with a short streaming reveal unless your system asks for reduced motion. Replies are rendered with paragraphs, lists, inline code, blockquotes, and fenced code blocks, and long answers finish their reveal in about a second.

**Start the sample chat** runs a guided path in about twenty seconds: it opens the sample project, sends one scripted prompt, reveals the answer, and adds three follow-up tasks to the project panel. After the first sample answer a single "Get the app" card points at the Windows download; dismissing it is remembered in this browser and it does not return. The card is in the tab order and Escape closes it, returning focus to the message box.

## Guided research journey

Choose **Open the full sample project** to open a dedicated sample project without replacing your existing projects. It includes:

- A multi-turn scripted conversation that narrows a broad topic into a research plan.
- Five editable project tasks for scoping, evidence collection, source review, comparison, and community feedback.
- Three clearly labeled fictional source-note placeholders. They are not citations, search results, or verified evidence.
- A substantial editable Markdown outline in the Draft Library.
- A prefilled Perspectives question with four review lenses ready for you to build into a local checklist.

The sample is designed to let visitors move between Chat, the project panel, Perspectives, and the Draft Library. It uses no AI model or web search unless you separately connect Ollama for live chat. The guided sample is saved in this browser as its own project and does not overwrite existing project data.

## What works in the browser

- Create, rename, switch between, and delete research projects.
- Keep conversations, tasks, source notes, and Markdown drafts together.
- Connect directly to an Ollama server running on your computer.
- Discover the models installed in Ollama and choose which one powers Prism Chat.
- Stream real model responses in Ask, Research, Documents, and Create modes.
- Use the current project draft as context for document-focused requests.
- Build a Perspectives brief from analytical, creative, practical, and skeptical review prompts.
- Save work in browser storage and import or export versioned Prism project files.
- Switch between dark and light themes.
- Open the built-in quick tour for a guided walkthrough of Chat, Perspectives, Projects, and AI settings.

Without an active Ollama connection, Chat remains in clearly labeled sample mode. Sample responses are examples, not generated answers.

## Plan with Perspectives

Perspectives builds a review brief in the browser from the selected analytical, creative, practical, and skeptical lenses. The brief is assembled locally from fixed prompts; it is not an AI-generated conclusion, source search, or research result. You can add it to the current project draft or download a Markdown copy. Use the prompts to identify assumptions and evidence to verify.

## Connect live AI with Ollama

The browser workspace uses the Ollama HTTP API directly from your browser. The model runs on your computer; Prism does not proxy prompts through a Prism backend and this page does not contain a cloud API key.

1. Install and open [Ollama for Windows](https://ollama.com/download/windows).
2. Install at least one model. Run `ollama list` in PowerShell to see models already installed.
3. Allow the hosted Prism website to make browser requests to Ollama. In PowerShell, run:

   ```powershell
   setx OLLAMA_ORIGINS "https://prismai-labs.github.io"
   ```

4. Quit Ollama from its system-tray icon, then start Ollama again so it reads the updated environment variable.
5. Open Prism, go to **Settings**, and select **Connect and find models**.
6. Choose one of the discovered models. Open Chat and send a message.

Ollama allows additional browser origins through `OLLAMA_ORIGINS`. Use the exact origin shown in your browser if Prism is hosted elsewhere. On Windows, Ollama reads user and system environment variables when it starts, so restart the application after changing the variable.

**Endpoint safety:** Prism permits HTTP only for loopback addresses (`localhost`, names ending in `.localhost`, `127.0.0.1`, and `::1`). IPv6 loopback is normalized to `localhost` for the browser request so it works with the site's Content Security Policy. A remote Ollama server must use HTTPS. Before connecting to a remote HTTPS endpoint, Prism displays the remote host and asks you to confirm that the server will receive prompts, recent conversation context, and (in Documents/Create modes) up to 8,000 characters of the current project draft. This confirmation is required again after every page reload or reconnection. Saved remote endpoints are never reconnected silently. The connected-state labels and privacy text identify local versus remote destinations. Connect only to a server you control or trust.

Official setup references: [Ollama server configuration and CORS origins](https://docs.ollama.com/faq#how-can-i-allow-additional-web-origins-to-access-ollama), [Ollama chat API](https://docs.ollama.com/api/chat), and [Ollama model list API](https://docs.ollama.com/api/tags).

## AI behavior and limits

- Ask, Research, Documents, and Create send messages to the selected Ollama model when connected.
- Documents and Create include the current project draft as context so the model can help revise or extend it.
- Research mode can help scope questions and review material you provide, but this browser workspace does not include a live web-search tool.
- Prism does not retrieve sources, verify citations, analyze uploaded documents, or make factual claims reliable by itself. Check important claims against original sources.
- AI output is streamed into the conversation. You decide what to keep and can edit the project draft before exporting it.
- Each project is limited to 300 conversation messages so saved conversations remain importable. Export a backup or start a new chat before reaching that limit. If stored project data cannot be parsed, Prism preserves the original raw localStorage value, blocks automatic overwrites, and offers a recovery download in Settings. Download that backup before choosing to replace the unreadable data or importing a replacement project.
- Each live AI response is capped at 2,048 generated tokens. Recent conversation context is capped at 48,000 characters, in addition to the current prompt and any explicitly included draft context.
- Model discovery rejects redirects, limits the response body to 1 MiB, and uses at most the first 100 discovered model names.
- The streamed NDJSON reader rejects records larger than 16,384 characters and buffers larger than 32,768 characters. The reader is cancelled and released when a response ends, fails, or is stopped. These client-side limits reduce accidental resource use but do not replace server-side quotas or authentication.

## Data and privacy

Projects, messages, tasks, and drafts are saved in this browser's local storage. The browser workspace does not upload those records to Prism.

When you use live chat, your prompt and recent conversation context are sent directly to the Ollama server address saved in Settings. A local loopback endpoint stays on this computer. If you configure a non-local HTTPS server, that server receives the request and Prism asks for explicit consent again after reload or reconnection. Remote HTTP is rejected. Do not send confidential material unless you control or trust the configured server. `OLLAMA_ORIGINS` only permits browser-origin access. It is not API authentication. Do not expose an unauthenticated Ollama listener to the public internet; use loopback/firewall controls or a properly authenticated trusted proxy.

The AI connection settings contain a schema version, the Ollama URL, selected model name, and enabled state. The browser workspace does not ask for or store provider API keys. AI settings are not included in exported project JSON files.

Use **Settings → Export projects (JSON)** to back up project work. Use **Clear all data** to remove projects and AI connection settings from this browser. Clearing site data in the browser also removes locally saved work.

## Troubleshooting

- **Could not connect:** make sure Ollama is running and the address in Settings is correct.
- **Browser blocked the request:** check that the exact Prism website origin is included in `OLLAMA_ORIGINS`, then restart Ollama.
- **No models found:** install a model and select Connect and find models again.
- **Model not found:** reconnect to refresh the model list, then choose an installed model.
- **Slow responses:** the first request may take longer while Ollama loads the model. Smaller models usually respond faster on modest hardware.

## Use the Windows applications

For the full Windows applications, including the native research and LaTeX workflows, download the [latest Prism AI release](https://github.com/prismai-labs/Prism-Ai/releases/latest) and follow the [installation guide](installation.md). The browser workspace is a companion preview and does not replace Prism Chat or Prism Studio.

## Browser security policy and hosting limits

The browser entry pages apply a restrictive Content Security Policy through a meta element. Scripts and assets are limited to this site, and the existing inline style blocks are allowed only by their exact SHA-256 hashes; inline style attributes are blocked. If an inline style block changes, update its CSP hash in that page. HTTPS connections are allowed for a user-selected Ollama endpoint, along with the default loopback HTTP addresses (`localhost` and `127.0.0.1`); IPv6 loopback is normalized to `localhost`. Plugins are blocked, and base URLs and form submissions are restricted.

A meta CSP cannot enforce `frame-ancestors`, and GitHub Pages repository files cannot configure arbitrary response headers. To prevent framing and set headers such as HSTS, `X-Content-Type-Options`, and `Permissions-Policy`, serve the site through a host or CDN where those response headers can be configured. The deployed response-header policy must be checked at the hosting layer; it is not claimed as verified by this repository change.
