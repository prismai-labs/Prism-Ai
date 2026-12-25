# Changelog

## 2026-12-25 · Website and release integrity correction

### Fixed
- Updated the landing page, browser-demo installer offer, Windows installation helper, release notes, README, release manifest and checksum file to the latest published Prism 3.2.0 security-update asset.
- Replaced the stale installer tag and SHA-256 digest with values verified against the immutable GitHub release asset metadata.
- Rebuilt the public homepage around the supplied Prism prism-and-light identity, real application screenshots, accurate local/cloud AI explanations, and clearer Windows installation paths.
- Added Organization, WebSite and SoftwareApplication structured data, updated canonical and social metadata, and refreshed the sitemap modification date.
- Added a documented website review record and regression checks for the release metadata.

### Notes
- The GitHub Pages site is publicly accessible. The repository already contains robots.txt and sitemap.xml; a missing sitemap was not reproduced.
- The connected Shopify account currently identifies itself as a generic trial store named My Store. It was not modified because it is not verified as Prism AI's storefront.
- Publishing this branch requires merging the pull request. No production branch or storefront was changed.

All notable user-visible changes to Prism AI will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to semantic versioning where practical.

## [Unreleased]

### Changed

- The browser demo landing page now leads with the Windows download: a plain headline and subhead lead into a primary "Download for Windows" button with the version, file size, SHA-256 digest and a verify link beside it, plus the existing note that the installer is unsigned and the app closed-source. "Try the live demo" is the secondary action, and the navigation carries a one-click download link.
- The demo opens on a seeded sample project with a short scripted exchange, so the conversation is not empty on first visit. Each of the four example prompts returns a labelled sample answer that reveals progressively, and the four benefit cards now show real screenshots of the browser demo with alt text and explicit dimensions.
- The privacy section became "Privacy and safety", covering what sample mode does not send, how the loopback Ollama setup works, the unsigned installer, and the warning that Prism does not verify sources. It links the checksum, the changelog and the security contact.
- Browser demo chat: distinct sender bubbles with timestamps and a copy control per message, a Prism mark avatar beside assistant replies, a four-prompt empty state, a typing indicator, a retry control on connection errors, and a jump-to-latest control when you scroll back through a long conversation.
- Chat replies now render paragraphs, numbered and bulleted lists, inline code, blockquotes, and fenced code blocks instead of showing literal Markdown, and long scripted answers reveal in about a second so the demo stays responsive.
- The composer now grows with its content, keeps Enter as send and Shift+Enter as a newline, disables send while the message is empty or a reply is pending, and keeps focus after sending. Conversations are still saved in this browser and can be cleared with confirmation.
- Documentation links on the published site now point to GitHub-rendered pages instead of raw Markdown files, which browsers were displaying as plain text.
- The nested `/demo/` path is a small redirect to the workspace instead of a second copy of the app.

- Every link from the website, sign-in preview, workspace preview, 404 page, README, and docs now opens the browser demo at `browser-demo.html`, so visitors land on the guided sample instead of the top of the demo's marketing page. The demo re-applies the anchor after rendering its generated Home screen.
- The interactive demo CTA is now labelled "Start the sample chat" to describe what it opens.

### Added
- A guided "Start the sample chat" path that loads the sample project, sends one scripted prompt, streams the labelled answer, and adds three follow-up tasks to the project panel in about twenty seconds.
- A dismissible "Get the app" card inside the demo, shown once after the first sample answer and remembered when dismissed.
- A 1200 by 630 social preview image built from the committed Prism mark by `scripts/make_social_preview.py`, now used by the Open Graph and Twitter tags with explicit dimensions and alt text.
- A sitemap `lastmod` for each published URL, a Prism mark on the 404 page and the redirect page, and tests that fail when a page links to a raw Markdown file, when a sitemap URL is missing, or when a logo reference points at a missing or remote file.
- Chat behaviour tests for sending, keyboard handling, disabled states, clearing, copying, composer growth, and scroll handling, plus hostile-payload coverage for message text, timestamps, error text, and example prompts.
- Tests for the scripted sample answers, their progressive reveal, the reduced-motion path, the download facts in the hero, and the dismissible app offer, each checked against a mutation of the code it covers.
- Before-and-after screenshots at 320, 768 and 1280 pixels under `docs/screenshots/phase-3.5/`.
- Light-mode captures for the four landing screenshots, swapped with the in-app theme through `data-shot-dark` / `data-shot-light`; the `prefers-color-scheme` source still covers a no-JS first paint.
- Escape dismisses the demo's "Get the app" card and returns focus to the composer; the dismiss control is a 44 px target.
- Tests for the sample label across the whole streaming reveal, the theme swap, and the keyboard path to the app offer, each with a mutation check.

### Repository

- `release-manifest.json` records the published version, asset name, byte count and SHA-256 for v3.1.0. A new cross-file test fails when the README, `SHA256SUMS`, `scripts/install.ps1`, `docs/installation.md`, the landing page or the CHANGELOG disagree with it.
- The landing page file size is now computed from the release byte count instead of being typed, so it cannot drift from the asset.
- The Git history scan now recognises `sk-proj-` and `sk-ant-` keys, which the previous generic `sk-` pattern missed because it stopped at the first hyphen. New tests build fake keys from fragments so no key-shaped literal is stored in the repository.
- GitHub Actions are pinned to immutable commit SHAs, and `.github/CODEOWNERS` names the maintainer as owner for workflows, scripts, and the browser workspace.
- Published release tags are treated as immutable. Corrections ship as new releases; existing tags are never moved.
- The download-verification instructions now state that the v3.1.0 release is immutable, so its digest is published in the release notes and the committed `SHA256SUMS`. Future releases attach `SHA256SUMS` before publishing so the checksum is available as a release asset.

## [3.2.0] - 2026-12-15

### Changed

- The documented Windows release is Prism 3.2.0, published as `Prism-3.2.0-Setup.exe` under tag `v3.2.0-windows-setup` (SHA-256 `dccb7877a81dcfbeb321e5b5335ee0daee1dcdfda44bbbc1572e9465ec35045f`). `release-manifest.json`, `SHA256SUMS`, `scripts/install.ps1`, the landing page and the installation documentation now agree on it.
- Added [release notes for 3.2.0](docs/releases/v3.2.0.md); the 3.1.0 notes are now marked as the previous release.

### Fixed

- Restored `browser-demo.html`, which the website, sitemap, documentation and CI still referenced after an earlier removal.
- Added the Prism mark to the site banner SVG so every SVG in the repository carries the same logo.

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
