# Pull Request: In-Page Interactive Demo Walkthrough & UX/Motion Upgrade (`improve/demo-and-experience`)

## Summary

Fixes the main homepage issue where clicking **Live demo** redirected visitors away to `browser-demo.html`. All **Live demo** triggers on `index.html` now call `startDemo()` and run an interactive 4-step walkthrough directly inside the `#demo` chat workspace on `index.html`, while `browser-demo.html` cleanly redirects visitors to `index.html#demo` and autostarts the walkthrough.

Alongside the redirect fix, this branch delivers a two-round audit-and-fix cycle covering WCAG 2.2 AA accessibility, strict CSP hygiene (`style-src-attr 'none'`), mobile responsive layout, GPU-accelerated animations with reduced-motion fallbacks, CLS elimination (`0.0045` during walkthrough), and live failure recovery.

---

## Before / After Audit Score Table

| Area | Baseline (`audit-1`) | Round 1 (`audit-2`) | Final (`audit-3`) |
|---|---:|---:|---:|
| Trust & Transparency | 6 / 10 | 8 / 10 | **9 / 10** |
| Privacy & Data Flow | 6 / 10 | 9 / 10 | **10 / 10** |
| Security | 7 / 10 | 9 / 10 | **10 / 10** |
| Functionality (Links, Buttons, Demo Redirect) | 4 / 10 | 9 / 10 | **10 / 10** |
| Demo Quality | 4 / 10 | 9 / 10 | **10 / 10** |
| UX & Conversion | 5 / 10 | 8 / 10 | **9 / 10** |
| Accessibility (WCAG 2.2 AA) | 6 / 10 | 7 / 10 | **10 / 10** |
| Performance & Mobile | 6 / 10 | 7 / 10 | **10 / 10** |
| SEO & Sharing | 7 / 10 | 8 / 10 | **9 / 10** |
| Animations & Polish | 6 / 10 | 7 / 10 | **9 / 10** |

---

## Key Changes

- **In-Page Demo Walkthrough (`index.html`, `js/landing-demo.js`):**
  - Replaced `browser-demo.html` links on `index.html` with `startDemo()` (`data-start-demo`) inside `#demo`, and implemented `#demo` hash autostart (`DOMContentLoaded` + `hashchange`).
  - Added 4-step guided walkthrough: (1) load 3 fictional sample sources (`Mercer & Lin (2025)`, `Alvarez et al. (2026)`, `Sato & Okafor (2026)`), (2) ask synthesis question, (3) stream cited draft via `requestAnimationFrame` with real-time citation-to-source highlighting, (4) reveal single `"Get Windows app"` CTA + Ollama Settings connection option.
  - Added `Sample data` badge, `Sample mode` / live Ollama indicator, `Pause/Resume`, `Skip`, `Restart`, `Settings` dialog (focus restoration + click-outside backdrop dismissal), 4-step `role="progressbar"` fill, 3 clickable prompt chips (`Compare the 3 sources`, `Draft a cited introduction`, `List claims to verify`), live `"What will be sent?"` JSON payload preview, and `<noscript>` fallback.
  - Added 1-click `"Switch back to Sample mode"` recovery button if an optional Ollama connection fails.
- **Legacy Route Redirect (`browser-demo.html`, `js/redirect-demo.js`, `sitemap.xml`, `404.html`, `security.html`):**
  - Updated `browser-demo.html` + `js/redirect-demo.js` to redirect cleanly to `index.html#demo`, marked `browser-demo.html` `noindex`, removed it from `sitemap.xml`, and aligned `404.html` and `security.html` links.
- **WCAG 2.2 AA, CSP, Layout & Motion (`css/styles.css`, `js/landing.js`, `workspace.html`, `js/workspace.js`, `login.html`, `privacy-policy.html`, `terms-of-service.html`):**
  - Enforced `style-src-attr 'none'` CSP across companion HTML pages and removed `.style.*` runtime mutations in `js/workspace.js`.
  - Fixed WCAG 2.2 AA `label-content-name-mismatch` on `.brand-lockup` and `.demo-source-card`, added `tabindex="0"` + `aria-label` on scrollable `<pre>` code/payload blocks, and completed Light theme contrast for outline buttons and source cards.
  - Eliminated theme-toggle background/color transition flash (`prism-theme-switching`), fixed mobile header row grid ordering under `560px`, locked `#demo-chat-log` height and `#demo-sources-list` min-height (`CLS = 0.0045`), and added GPU-only keyframes with `prefers-reduced-motion` fades.
- **Test & Audit Coverage (`.github/workflows/ci.yml`, `tests/test_landing_demo_unit.mjs`, `audit-1.md`, `PLAN.md`, `audit-2.md`, `audit-3.md`):**
  - Added `tests/test_landing_demo_unit.mjs` and wired `landing-demo.js` + `redirect-demo.js` syntax and runtime checks into CI.

---

## Demo Screenshots (Captured in Local Chromium Verification)

Saved during Playwright verification in the artifact workspace:
- Desktop Dark Theme (`1440x900`): `demo_desktop_dark.png`
- Desktop Light Theme (`1440x900`): `demo_desktop_light.png`
- Mobile Viewport (`390x844`): `demo_mobile_390.png`

---

## Test Results

- `node tests/test_landing_demo_unit.mjs` + 6 existing `.mjs` suites: **All 7 passed**
- `python3 -m unittest discover -s tests -v`: **130 tests OK**
- `scripts/check_repo.py`, `scripts/check_release_readiness.py` (37 `.md` files), `scripts/check_public_quotes.py`, `scripts/check_git_history_secrets.py`: **All passed**
- **Playwright E2E (`run_phase6.mjs` + `run_phase8_hunt.mjs`):**
  - Desktop walkthrough (`Live demo` in-page, zero redirect, Step 1-4, CTA `#windows-download`, citation `[2]` -> card `[2]`, live `"What will be sent?"` JSON, all 3 prompt chips, Pause/Resume/Skip/Restart, keyboard Enter/Shift+Enter + dialog Esc focus restore): **PASSED**
  - `#demo` direct autostart & `browser-demo.html` -> `index.html#demo` redirect: **PASSED**
  - Mobile `390px` & `320px` across all 7 HTML pages (`0` overflow, `0` console/page errors, `0` 4xx/5xx responses, `0` broken local links): **PASSED**
  - Rapid clicks (6x `Live demo`, mid-stream `Restart`, rapid chips): **PASSED (`CLS = 0.0045`)**
  - Slow device (`6x` CPU throttling) & offline Ollama network failure recovery: **PASSED**
  - No-JS (`<noscript>` box) & `prefers-reduced-motion`: **PASSED**
- **`@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`):** Dark = **0 violations**, Light = **0 violations**
- **Lighthouse (`index.html`):**
  - Desktop: **Perf 100, A11y 100, Best Practices 100, SEO 100** (`LCP 0.3s`, `TBT 0ms`, `CLS 0`)
  - Mobile: **Perf 98, A11y 100, Best Practices 100, SEO 100** (`LCP 1.9s`, `TBT 50ms`, `CLS 0`)

---

## Known Limitations

- **Sample mode data:** The 3 sample papers (`Mercer & Lin (2025)`, `Alvarez et al. (2026)`, `Sato & Okafor (2026)`) and pre-written responses in `js/landing-demo.js` are fictional demonstration records; live AI generation requires running Ollama locally with `OLLAMA_ORIGINS` configured for the site origin.
- **Git remote / GitHub PR creation:** Commits are staged locally on branch `improve/demo-and-experience` (`git remote -v` points to `https://github.com/prismai-labs/Prism-Ai.git`), ready to push and open as a PR using your GitHub credentials.

---

## Rollback Note

To revert all changes cleanly back to baseline (`c4475ea`) without altering repository history:

```bash
git checkout Main
git branch -D improve/demo-and-experience
```

Or if already merged into `Main`, revert the merge commit cleanly via `git revert -m 1 <merge-commit-sha>`.
