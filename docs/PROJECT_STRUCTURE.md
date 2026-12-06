# Project structure

This repository contains the Prism AI public website, two browser-based preview experiences, documentation, planning records, and repository-maintenance tools. It is not the complete source tree for the separately distributed Windows applications.

## Unified website routes

| Route / directory | Purpose | Notes |
|---|---|---|
| `index.html` | Main Prism AI marketing and product website | Canonical GitHub Pages homepage, product overview, Windows release links, docs and community navigation. |
| `browser-demo.html` | Interactive browser workspace | The former root app preview, with Chat, Perspectives, Projects, Settings, guided tour, local project storage, and optional direct Ollama connection. |
| `login.html` | Chat + Studio sign-in preview | Local sample profiles only; no production identity provider or remote account verification. |
| `workspace.html` | Chat + Studio browser preview | Separate mock UI for research conversations and LaTeX writing. Data is browser-local and default AI/auth/database/PDF modes are mock. |
| `css/styles.css` | Shared visual system for the Chat + Studio preview | Theme, layout, controls, responsive behavior, focus, and reduced-motion rules. |
| `js/` | Chat + Studio preview modules | API adapters, mock database, auth simulation, landing/login controllers, AI service, and workspace behavior. |
| `demo.js`, `demo.css` | Interactive browser-demo behavior and styles | Kept at the root because the demo script resolves its image assets relative to its own script URL and the existing runtime tests exercise these canonical paths. |
| `demo-tour.js`, `demo-tour.css` | Interactive browser-demo guided tour | Loaded only by `browser-demo.html` and the retained docs demo alias. |
| `assets/` | Shared brand marks, screenshots, and social images | Use the canonical files here rather than copying assets into page folders. |
| `docs/index.html` | Retained documentation-path entry to the interactive browser demo | Uses the single root demo script/style source; it is not a second copy of the app code. |
| `docs/` | User guides, project structure, security, and release notes | Keep current route references aligned with this table. |
| `tests/` | Browser-demo runtime contracts and repository checks | Run the checks below after changing routes, assets, or API behavior. |

## Folder consolidation

The previous `website/` and `demo/` directories have been consolidated into this root-level project. The marketing site, login preview, and Chat + Studio preview now live beside the interactive browser demo route. There is one shared `css/` directory and one shared `js/` directory for the Chat + Studio preview; the existing interactive demo keeps its tested root-level entry files.

There is no package manager, framework bundler, or third-party build dependency in this static website. Do not introduce a build step unless the project actually adopts a framework or dependency that needs one.

## Run locally

From the repository root, run:

```powershell
python -m http.server 8000
```

Open `http://localhost:8000/` for the main site, `http://localhost:8000/browser-demo.html` for the interactive demo, `http://localhost:8000/login.html` for the sample sign-in page, and `http://localhost:8000/workspace.html` for the Chat + Studio preview. A local HTTP server is recommended because browser storage, clipboard and network APIs vary when files are opened directly from disk.

## Browser preview limits

The interactive browser demo stores projects in browser storage and can optionally send prompts directly to a user-configured Ollama endpoint. Its sample answers and source cards are explicitly fictional; it does not provide web search, source retrieval, or citation verification.

The Chat + Studio preview is a separate demonstration of that UI. Its sample sign-in and provider-account selection are simulations. The included mock database stores data in browser storage; no production backend, real OAuth callback/token exchange, multi-device account sync, or live Tectonic compiler is included. Optional provider calls made from this browser page send content and the supplied key directly from the browser to the configured endpoint. Browser-delivered API keys are visible to same-origin JavaScript and must not be treated as server-side secrets. See the preview notice and [security policy](../SECURITY.md) before enabling integrations.

## Maintenance

- Update route links, canonical metadata and `sitemap.xml` when adding or renaming pages.
- Keep the browser demo's CSP and inline style hashes synchronized if its inline style blocks change.
- Keep tests pointed at the single root demo source; do not restore a copied app beneath `demo/`.
- Keep historical release screenshots and notes clearly versioned; do not present historical mockups as verified current app screenshots.
- Do not claim the browser previews represent the full Windows applications.

## Local quality checks

```powershell
node --check demo.js
node --check demo-tour.js
node --check js/api-connections.js
python -m unittest discover -s tests -v
python scripts/check_repo.py
python scripts/check_release_readiness.py
```

The quote-file and full Git-history secret checks also need a complete Git checkout, not only a source archive. Static source checks do not replace real-browser, provider, or Windows-app testing.
