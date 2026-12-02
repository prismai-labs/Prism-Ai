# Changelog

All notable user-visible changes to Prism AI will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to semantic versioning where practical.

## [Unreleased]

### Changed

- Browser demo chat: distinct sender bubbles with timestamps and a copy control per message, a Prism mark avatar beside assistant replies, a four-prompt empty state, a typing indicator, a retry control on connection errors, and a jump-to-latest control when you scroll back through a long conversation.
- The composer now grows with its content, keeps Enter as send and Shift+Enter as a newline, disables send while the message is empty or a reply is pending, and keeps focus after sending. Conversations are still saved in this browser and can be cleared with confirmation.
- Documentation links on the published site now point to GitHub-rendered pages instead of raw Markdown files, which browsers were displaying as plain text.
- The nested `/demo/` path is a small redirect to the workspace instead of a second copy of the app.

### Added

- A sitemap `lastmod` for each published URL, a Prism mark on the 404 page and the redirect page, and tests that fail when a page links to a raw Markdown file, when a sitemap URL is missing, or when a logo reference points at a missing or remote file.
- Chat behaviour tests for sending, keyboard handling, disabled states, clearing, copying, composer growth, and scroll handling, plus hostile-payload coverage for message text, timestamps, error text, and example prompts.

### Repository

- Release tags were re-pointed to commits on `Main` whose trees are byte-identical to the commits they referenced before (`v0.1.0`, `v1.0.0` and `v2.0.0` to the same tree, `v3.1.0` to its own). The previous tag targets are preserved as `archive/v0.1.0-orphan`, `archive/v1.0.0-orphan`, `archive/v2.0.0-orphan` and `archive/v3.1.0-orphan` so the original history stays recoverable. No file contents changed.

## [3.1.0] - 2026-10-13

Prism AI 3.1.0 is a Windows release containing Prism Chat and Prism Studio. It is an early-stage release; review the installation guide and limitations before use.

### Added

- **Prism Chat** for research projects, conversations, source material, and Markdown documents.
- **Prism Studio** for AI-assisted LaTeX writing and document workflows.
- Local-model support through Ollama.
- Cloud-provider support through user-configured Google Gemini, Anthropic, or OpenAI API keys.
- Refreshed release and installation documentation.

### Before installing

- Download the Windows `.exe` installer from the [3.1.0 release page](https://github.com/prismai-labs/Prism-Ai/releases/tag/v3.1.0). GitHub's source-code archives are not installers.
- See the [installation guide](docs/installation.md) and [Ollama setup guide](docs/local-models.md).

### Limitations and privacy

- Windows is the supported platform for this release.
- Live AI requires a configured local model or cloud provider. Prism Chat may show offline demo behavior when live AI is unavailable.
- Cloud requests send included content to the provider you configure. Local inference does not mean every feature works offline.
- Retrieved sources, AI answers, and citations can be incomplete or wrong. Review original sources and verify important claims.
- Prism AI is early-stage software; features and behavior may change between releases.


## Historical releases

- [v2.0.0](https://github.com/prismai-labs/Prism-Ai/releases/tag/v2.0.0) is an earlier product milestone.
- [v1.0.0 historical release notes](docs/releases/v1.0.0.md) describe the original educational PyTorch Transformer prototype. That release is not the current Windows research and writing product.
