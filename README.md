# Prism AI

<p align="center">
  <img src="assets/identity/hero-dark.svg#gh-dark-mode-only" width="100%" alt="Prism AI research and writing workspace">
  <img src="assets/identity/hero-light.svg#gh-light-mode-only" width="100%" alt="Prism AI research and writing workspace">
</p>

**A Windows workspace for moving from research notes to structured writing.** Prism Chat brings projects, source material and Markdown together. Prism Studio supports LaTeX papers, presentations, BibTeX references and PDF compilation.

[**Explore the browser demo**](https://prismai-labs.github.io/Prism-Ai/browser-demo.html) · [**Take the guided tour**](#from-a-source-to-a-draft) · [Get Prism for Windows](https://github.com/prismai-labs/Prism-Ai/releases/latest) · [Handbook](docs/README.md)

## Choose your starting point

Expand a path to see the next step.

<details open>
  <summary><strong>Explore in the browser</strong></summary>

  [Open the interactive browser demo](https://prismai-labs.github.io/Prism-Ai/browser-demo.html) to explore sample projects, conversations and Markdown drafts. The default experience uses fictional sample content. [Read the browser guide](docs/browser-demo.md) for its capabilities and limits.
</details>

<details>
  <summary><strong>Install on Windows</strong></summary>

  Start with the [latest Windows release](https://github.com/prismai-labs/Prism-Ai/releases/latest), then follow the [installation guide](docs/installation.md). Once installed, try the [first-session walkthrough](docs/first-session.md).
</details>

<details>
  <summary><strong>Write a LaTeX paper</strong></summary>

  Follow the [LaTeX workflow](docs/latex-workflow.md) for drafting, references and compilation. You can first inspect the [Studio browser preview](https://prismai-labs.github.io/Prism-Ai/workspace.html?mode=studio), which uses simulated behavior.
</details>

<details>
  <summary><strong>Configure local or cloud AI</strong></summary>

  Read the [Ollama guide](docs/local-models.md) for local models or the [installation and provider guide](docs/installation.md) for supported cloud providers. Chat and Studio have separate settings.
</details>

## From a source to a draft

[![Prism Chat browser preview in sample mode](assets/identity/prism-chat-browser-preview.png)](https://prismai-labs.github.io/Prism-Ai/workspace.html?mode=chat)

*Browser preview in sample mode, captured 25 December 2026. The packaged Windows applications differ.* [View the Studio preview](https://prismai-labs.github.io/Prism-Ai/workspace.html?mode=studio) · [Studio capture](assets/identity/prism-studio-browser-preview.png)

1. **Explore a project.** [Open the Chat preview](https://prismai-labs.github.io/Prism-Ai/workspace.html?mode=chat) to see how projects, source material and Markdown notes fit together.
2. **Review a draft.** [Open the Studio preview](https://prismai-labs.github.io/Prism-Ai/workspace.html?mode=studio) to inspect the writing interface. Follow the [LaTeX workflow](docs/latex-workflow.md) for the Windows application.
3. **Check the finished document.** Compile with Tectonic in Studio and check important claims against their original sources. [Read the research workflow](docs/research-workflow.md).

<details>
  <summary>See the citation handoff</summary>

  ![A source marker becoming a LaTeX citation](assets/identity/workflow.svg)

  A marker such as `[S1]` can become `\cite{prismS1}` with a matching BibTeX entry. Check the underlying source before relying on the citation. [Research workflow](docs/research-workflow.md) · [LaTeX workflow](docs/latex-workflow.md)
</details>

The public repository contains the browser workspace, documentation and project records. The complete source for the packaged Windows applications is not included here.

## Get Prism AI for Windows

[Download the latest release](https://github.com/prismai-labs/Prism-Ai/releases/latest)

The latest published Windows release documented in this README is **v3.2.0**. Download the Windows installer (.exe) from the release assets. GitHub's source-code ZIP and tar archives are not installers.

**Recommended:** download the installer directly from the [latest release](https://github.com/prismai-labs/Prism-Ai/releases/latest). Review the release notes and verify the published SHA-256 digest before launching it.

### Verify your download

The v3.2.0 release is immutable, so its only downloadable asset is the installer and a checksum file cannot be added to it after publication. The release notes publish the installer's SHA-256 digest, and the copy committed in this repository ([SHA256SUMS](SHA256SUMS)) contains the same digest. Download the installer, then compare the digest before running anything:

<pre><code>Get-FileHash .\Prism-3.2.0-Setup.exe -Algorithm SHA256
Get-Content .\SHA256SUMS</code></pre>

The installer's digest must match the line for <code>Prism-3.2.0-Setup.exe</code>. If the values differ, delete the file and download it again. The expected digest for <code>Prism-3.2.0-Setup.exe</code> is `dccb7877a81dcfbeb321e5b5335ee0daee1dcdfda44bbbc1572e9465ec35045f`.

### Optional PowerShell helper

The repository includes an installer helper pinned to v3.2.0. It refuses to launch the installer if the SHA-256 digest does not match. Download and inspect the script before running it; do not pipe a remote script directly into PowerShell:

<pre><code>
$script = Join-Path $env:TEMP "install-prism-ai.ps1"
Invoke-WebRequest -Uri "https://raw.githubusercontent.com/prismai-labs/Prism-Ai/Main/scripts/install.ps1" -OutFile $script
Get-Content $script
& $script
</code></pre>

The helper is not a signed installer and it is not a substitute for verifying the download yourself. Check the releases page for a newer version before using this pinned helper.

### Source and signing status

The Windows applications and the <code>Prism-3.2.0-Setup.exe</code> installer are closed-source. This repository contains the browser workspace, documentation, project records, and repository automation only. The v3.2.0 installer is currently not code-signed, so Windows SmartScreen may warn you when you run it. Verify the published SHA-256 digest before launching it, and download only from this repository's releases.

Need help? Start with the [Windows installation guide](docs/installation.md).

## One workflow, two applications

| Application | What it is for |
|---|---|
| **Prism Chat** | Organize research projects, conversations, source material, and Markdown notes. |
| **Prism Studio** | Write LaTeX papers and presentations, manage BibTeX references, review AI-proposed edits, and compile PDFs with Tectonic. |

The two applications have separate AI settings. Configuring a provider in Prism Chat does not automatically configure Prism Studio.

## Choose your AI setup

<details>
  <summary><strong>Local AI with Ollama</strong></summary>

  - Run model inference on your own computer.
  - Choose an Ollama model that fits your hardware.
  - Keep in mind that downloads and some other features may still require internet access.

  [Local models and Ollama guide](docs/local-models.md)
</details>

<details>
  <summary><strong>Cloud AI with your own key</strong></summary>

  - Configure your own API key for a supported provider.
  - The v3.2.0 documentation lists Google Gemini, Anthropic, and OpenAI.
  - Content included in requests is sent to the provider you configure. Provider pricing, privacy, and usage limits apply.

  Prism does not provide cloud API keys. Review provider terms before sending private material.

  [Installation and provider setup](docs/installation.md)
</details>

## Try the browser workspace

[Open the Prism AI interactive browser demo](https://prismai-labs.github.io/Prism-Ai/browser-demo.html)

Explore projects, conversations, tasks, Perspectives, Markdown drafts, and the interactive interface without installing the Windows applications or creating an account. The separate [Chat + Studio preview](https://prismai-labs.github.io/Prism-Ai/workspace.html) demonstrates a different mock browser UI. The browser workspace can also connect directly to an Ollama server running on your computer for live model responses.

<details>
  <summary><strong>Read this before using a browser preview</strong></summary>

  - Without an active Ollama connection, the interactive demo uses clearly labeled sample responses and fictional source cards.
  - The interactive demo does not include live web search, source retrieval, citation verification, or cloud AI providers.
  - The separate Chat + Studio preview uses simulated sign-in and browser-local data, not production accounts or cloud synchronization. Its default AI, database, and PDF/compiler behaviors are mock implementations.
  - Optional provider calls from the Chat + Studio preview send the prompt and supplied API key directly from the browser to the endpoint you configure. Do not use a key you cannot expose to same-origin browser JavaScript.
  - Projects and drafts are saved in your browser's local storage. When live AI is connected, prompts and recent conversation context are sent directly to the Ollama server address you configure.
  - Both browser experiences are previews. The Chat + Studio preview uses mock authentication and browser-local demo storage; neither browser preview replaces the packaged Prism Chat or Prism Studio applications.

  Read the [browser workspace guide](docs/browser-demo.md) for connection instructions, privacy details, and limitations.
</details>

## Start here

1. Read [Your first Prism AI session](docs/first-session.md).
2. Install the Windows applications from the [latest release](https://github.com/prismai-labs/Prism-Ai/releases/latest).
3. Create a focused project in Prism Chat and organize your notes.
4. Open Prism Studio to draft a short LaTeX document or presentation.
5. Review AI-proposed changes and verify important claims against original sources.

Prism does not guarantee that AI-generated answers, retrieved material, or citations are accurate. Always check important claims and references yourself.

## Documentation

- [Prism AI handbook](docs/README.md)
- [First session guide](docs/first-session.md)
- [Windows installation and troubleshooting](docs/installation.md)
- [Browser workspace guide](docs/browser-demo.md)
- [Ollama and local models](docs/local-models.md)
- [Research and Markdown workflow](docs/research-workflow.md)
- [LaTeX writing workflow](docs/latex-workflow.md)
- [FAQ](docs/faq.md)
- [Roadmap](project/ROADMAP.md)
- [Changelog](CHANGELOG.md)
- [Project structure](docs/PROJECT_STRUCTURE.md)
- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)

For the complete documentation index, visit the [Prism AI handbook](docs/README.md).

## Project status and transparency

- **Platform:** Windows for the documented desktop release.
- **Release:** v3.2.0 is the latest published release documented in this repository. Check GitHub Releases for updates.
- **Stage:** Early-stage software. Features and behavior may change.
- **Local AI:** Local inference does not mean every feature works offline.
- **Accuracy:** AI output and citations can be incomplete or incorrect. Verify important information.
- **Privacy:** Cloud requests send included content to the provider you configure. Do not submit sensitive material unless you understand that provider's data handling.

This public repository contains the browser workspace, documentation, project records, and repository automation. It does **not** currently contain the complete source code for the packaged Windows applications. Changes to the browser workspace do not automatically change Prism Chat or Prism Studio.

The repository's [MIT License](LICENSE) applies to the files covered by that license in this repository. It does not automatically cover omitted components, third-party software, or separately distributed assets. Check the notices and license terms included with each release.

## Community and support

- [Report a bug or request a feature](https://github.com/prismai-labs/Prism-Ai/issues)
- [GitHub Discussions](https://github.com/prismai-labs/Prism-Ai/discussions)
- [Prism AI on Reddit](https://www.reddit.com/r/PrismAIApp/)
- [Instagram: @prismhq.ai](https://www.instagram.com/prismhq.ai/)
- [DEV Community](https://dev.to/prismaidev)

The support policy targets acknowledgement of actionable public issues and private security reports within 24 hours. This is an acknowledgement target, not a guarantee of resolution. Read the [support policy](docs/support.md).

When reporting a problem, include the affected application, Prism version, Windows version, steps to reproduce, and sanitized error messages. Never post API keys, passwords, private research, or private conversations in public.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Documentation, accessibility, testing, and browser-workspace contributions are welcome. See [good first issues](docs/good-first-issues.md) for scoped tasks.

## Project history

Prism AI began as an educational PyTorch Transformer prototype. The historical [v1.0.0 release notes](docs/releases/v1.0.0.md) describe that earlier project. It is not the current Windows research and writing product.
