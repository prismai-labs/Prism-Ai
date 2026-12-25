# Prism AI website overhaul record

Date: 2026-12-25
Repository: https://github.com/prismai-labs/Prism-Ai
Branch: feat/prism-site-overhaul-release-sync

## Scope and verified facts

- The public GitHub Pages homepage returned HTTP 200 during the live inspection.
- The repository already contains robots.txt and sitemap.xml; the missing-sitemap finding was not reproduced.
- The current public homepage linked to an obsolete v3.2.0 installer tag and showed an obsolete SHA-256 digest.
- GitHub's latest immutable release is v3.2.0-windows-setup-2, named Prism AI 3.2.0 Security Update.
- Its Windows asset is Prism-3.2.0-Setup.exe, 31,165,988 bytes, with release API digest ac926c6c4349af37ceca3d3e76f14839cd14bfd6e1b36ae77a7f1a1fdc2ef94e.
- Prism Chat and Prism Studio are separate Windows applications with separate AI settings.
- The public browser demo is separate from the packaged desktop applications. Sample mode uses scripted responses; the browser demo can connect directly to a configured Ollama server.
- Cloud requests send included content to the provider configured by the user. Prism does not supply cloud API keys.
- The installer is not code-signed; the build channel is development and the release is not yet a qualified Windows release.
- Windows LaTeX compilation has preflight and output checks but no OS sandbox.

## Implemented on this branch

- Rebuilt the homepage with the supplied Prism prism-and-light visual identity, real Chat and Studio screenshots, responsive navigation, clear product journey, accurate local/cloud explanation, privacy boundaries, installation guidance, FAQs and support links.
- Added semantic headings, skip navigation, keyboard focus styling, responsive layouts, reduced-motion handling, and copyable checksum control.
- Added Organization, WebSite and SoftwareApplication JSON-LD; refreshed title, description, canonical URL and social metadata.
- Corrected the installer URL, SHA-256, asset size, helper script, README, release notes, release manifest, checksum file, and browser demo's installer offer.
- Updated the sitemap homepage last-modified date and added release-overhaul notes.

## Shopify scope

The connected Shopify account reports a trial store named My Store on r9ctrj-ug.myshopify.com. It is not verified as Prism AI's storefront. No theme, store data, billing, password, or publication settings were changed.

## Not verified / launch handoff

- This feature branch is not live on GitHub Pages until the PR is reviewed and merged.
- The GitHub Pages settings API endpoint was not available through the connected GitHub integration, so the configured publishing source was not independently verified.
- No Lighthouse or browser-console run was available in this execution path. Static accessibility and responsive implementation were reviewed in source; actual device rendering still needs a browser QA pass.
- Shopify storefront publication and account-owner billing/password actions remain outside this verified Prism site deployment.
