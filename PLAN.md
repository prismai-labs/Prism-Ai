# Prism AI  -  Phase 2 Ranked Improvement Plan

**Branch:** `improve/demo-and-experience`

## Ranked Backlog (Quick Wins First)

| Rank | Item | Effort | Phase | Status / Decision |
|---:|---|---|---:|---|
| 1 | **Remove `browser-demo.html` redirect from `index.html` + add `startDemo()` & `#demo` autostart** | M | Phase 3 | **Do.** Fixes the core UX break; clicking "Live demo" plays inside the chat on `index.html`, and `browser-demo.html` redirects to `index.html#demo`. |
| 2 | **Build scripted 4-step walkthrough inside `index.html` chat** (3 sources -> ask question -> cited draft with linked citations -> "Get Windows app" CTA + Ollama note, `Sample data` badge, Pause/Skip/Restart, step progress, 3 clickable prompt chips, visible "What will be sent?" panel) | L | Phase 3 | **Do.** Delivers a complete, self-contained interactive product experience without leaving the homepage. |
| 3 | **Fix `index.html` navigation, `<noscript>` fallback, security links, and CSP + `referrer` meta** | S | Phase 3 | **Do.** Aligns nav (`Home`, `Handbook`, `Get Windows app`, `Sample mode`, `My Prism`), adds `<noscript>` + `security.html` footer link + strict CSP. |
| 4 | **Remove inline `style="..."` in `workspace.html` / `login.html` / `workspace.js` & add CSP** | S | Phase 3 | **Do.** Quick security/hygiene win across companion pages. |
| 5 | **Fix mobile sub-12px font sizes, contrast ratios, and `overflow-x: hidden` -> `clip`** | S | Phase 5 | **Do.** Quick WCAG 2.2 AA and sticky-header reliability win. |
| 6 | **Add Schema.org JSON-LD (`SoftwareApplication`) & clean `sitemap.xml` canonicals** | S | Phase 3 | **Do.** Improves SEO/rich sharing without third-party scripts. |
| 7 | **GPU-only 60fps animations + `prefers-reduced-motion` + Light/Dark parity** | M | Phase 7 | **Do.** Replace `background-position`/`left` animations with `transform`/`opacity`; add natural typing, message slide/fade, source-to-citation linking glow, and visual polish. |
| 8 | **Automated E2E (Playwright), axe-core, Lighthouse, keyboard, no-JS, and reduced-motion suite** | M | Phase 6 & 8 | **Do.** Real browser verification across desktop & mobile viewports plus failure-hunt stress tests. |
|  -  | **Rewrite `privacy-policy.html` / `terms-of-service.html` legal text for LUMO bot** |  -  |  -  | **Skip.** Those are legal policy documents for the LUMO Discord app; we will only add a non-intrusive back-link to `index.html` and meta tags without altering legal terms. |
|  -  | **Replace `workspace.html` / `login.html` or Windows installer binary** |  -  |  -  | **Skip.** Out of scope and `Prism-3.1.0.exe` is an external GitHub Release binary; keep `workspace.html` working as the `My Prism` / Chat+Studio companion preview. |
|  -  | **Add any analytics, trackers, or third-party CDN scripts** |  -  |  -  | **Skip (prohibited).** Violates privacy rules and CSP. |
