<p align="center">
  <img src="https://raw.githubusercontent.com/prismai-labs/.github/main/profile/assets/prism-mark.svg" alt="Prism AI Labs faceted prism mark" width="92">
</p>

<h1 align="center">Prism AI</h1>

<p align="center">
  <strong>Your research. Your writing. Your AI.</strong><br>
  A Windows-first workspace for moving from research material to structured writing.
</p>

<p align="center">
  <a href="https://github.com/prismai-labs/Prism-Ai/releases/latest">Download for Windows</a> ·
  <a href="https://prismai-labs.github.io/Prism-Ai/browser-demo.html">Explore the browser demo</a> ·
  <a href="docs/README.md">Open the handbook</a> ·
  <a href="https://github.com/prismai-labs/Prism-Ai/issues">Report an issue</a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square"></a>
  <a href="https://github.com/prismai-labs/Prism-Ai/actions/workflows/ci.yml"><img alt="CI status" src="https://img.shields.io/github/actions/workflow/status/prismai-labs/Prism-Ai/ci.yml?branch=Main&label=CI"></a>
  <a href="https://www.instagram.com/prismhq.ai/"><img alt="Instagram" src="https://img.shields.io/badge/Instagram-%23E4405F.svg?style=flat-square&logo=Instagram&logoColor=white"></a>
  <a href="https://www.reddit.com/r/PrismAIApp/"><img alt="Reddit community" src="https://img.shields.io/badge/Reddit-%23FF4500.svg?style=flat-square&logo=reddit&logoColor=white"></a>
  <a href="https://dev.to/prismaidev"><img alt="DEV Community" src="https://img.shields.io/badge/DEV.to-%230a0a0a.svg?style=flat-square&logo=devdotto&logoColor=white"></a>
</p>

<p align="center">
  <img src="prism-banner.jpg" alt="Prism AI research and writing workspace" width="100%">
</p>

## Pick your path

<table>
  <tr>
    <td width="33%" valign="top">
      <strong>01 · Install</strong>
      <p>Get the packaged Windows apps and follow the first-session guide.</p>
      <a href="https://github.com/prismai-labs/Prism-Ai/releases/latest">Windows release</a>
    </td>
    <td width="33%" valign="top">
      <strong>02 · Explore</strong>
      <p>Try the browser interface before installing. The demo and desktop apps are clearly separated.</p>
      <a href="https://prismai-labs.github.io/Prism-Ai/browser-demo.html">Browser demo</a>
    </td>
    <td width="33%" valign="top">
      <strong>03 · Understand</strong>
      <p>Learn the research-to-writing flow, AI choices, and privacy boundaries.</p>
      <a href="docs/README.md">Product handbook</a>
    </td>
  </tr>
</table>

<details>
  <summary><strong>What happens between a source and a finished paper?</strong></summary>

  1. Organize a research project, conversation, source material, and Markdown notes in **Prism Chat**.
  2. Develop the outline and keep the supporting source material close to the work.
  3. Move the draft into **Prism Studio**, review the LaTeX and BibTeX handoff, and inspect AI-proposed edits.
  4. Compile the paper or presentation to PDF with Tectonic.
  5. Check important claims against the original sources. A valid citation key does not prove that a claim is correct.

  [Read the research workflow](docs/research-workflow.md) · [Read the LaTeX workflow](docs/latex-workflow.md)
</details>

---

## Get Prism AI for Windows

[Download the latest release](https://github.com/prismai-labs/Prism-Ai/releases/latest)

The latest published Windows release documented in this README is **v3.2.0**. Download the Windows installer (.exe) from the release assets. GitHub's source-code ZIP and tar archives are not installers.

**Recommended:** download the installer directly from the [latest release](https://github.com/prismai-labs/Prism-Ai/releases/latest). Review the release notes and verify the published SHA-256 digest before launching it.

### Verify your download

The v3.2.0 release is immutable, so its only downloadable asset is the installer and a checksum file cannot be added to it after publication. The release notes publish the installer's SHA-256 digest, and the copy committed in this repository ([SHA256SUMS](SHA256SUMS)) contains the same digest. Download the installer, then compare the digest before running anything:

<pre><code>Get-FileHash .\Prism-3.2.0-Setup.exe -Algorithm SHA256
Get-Content .\SHA256SUMS</code></pre>

The installer's digest must match the line for <code>Prism-3.2.0-Setup.exe</code>. If the values differ, delete the file and download it again. The expected digest for <code>Prism-3.2.0-Setup.exe</code> is <code>dccb7877a81dcfbeb321e5b5335ee0daee1dcdfda44bbbc1572e9465ec35045f</code>.

### Optional PowerShell helper

The repository includes an installer helper pinned to v3.2.0. It refuses to launch the installer if the SHA-256 digest does not match. Download and inspect the script before running it; do not pipe a remote script directly into PowerShell:

<pre><code>$script = Join-Path $env:TEMP "install-prism-ai.ps1"
Invoke-WebRequest -Uri "https://raw.githubusercontent.com/prismai-labs/Prism-Ai/Main/scripts/install.ps1" -OutFile $script
Get-Content $script
& $script</code></pre>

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