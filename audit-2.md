# Prism AI - Phase 4 Re-Audit (`audit-2.md`)

**Target:** `https://prismai-labs.github.io/Prism-Ai/` (branch `improve/demo-and-experience`, after Phase 3 Round 1 commit `de128e9`)  
**Audit Date:** 2026-12-07  
**Verification Status:** `130` Python unittest checks + `7` Node `.mjs` tests + `check_repo.py` + `check_release_readiness.py` + `check_public_quotes.py` + static contrast calculation all passed. Live Chromium, `axe-core`, and Lighthouse runs remain **`unverified`** until Phase 6.

---

## Before / After Comparison Table

| # | Area | Baseline (`audit-1`) | After Round 1 (`audit-2`) | Delta | Evidence & Remaining Gaps |
|---|---|---:|---:|---:|---|
| 1 | **Trust & Transparency** | 6 / 10 | **8 / 10** | +2 | Added visible `Sample data` badge (`index.html:194`), `What will be sent?` panel (`index.html:289-302`), direct `security.html` links (`index.html:468,480`), and home links on legal pages. Remaining: update `security.html:31,54` to mention `index.html#demo` and `prism_landing_ollama_v1`. |
| 2 | **Privacy & Data Flow** | 6 / 10 | **9 / 10** | +3 | Enforced strict CSP + `style-src-attr 'none'` + `referrer` on `index.html:5-6`, `workspace.html:6-7`, `login.html:6-7`, `browser-demo.html:5-6`. Always-visible JSON payload preview updates live in `js/landing-demo.js:230-258`. Loopback-only HTTP and explicit remote HTTPS checkbox consent in `js/landing-demo.js:126-148,660-672`. |
| 3 | **Security** | 7 / 10 | **9 / 10** | +2 | Eliminated inline `style="..."` and JS `.style.` mutations across `index.html`, `workspace.html`, `login.html`, `js/workspace.js:967-968`, `js/landing.js:85`. Safe DOM node creation in `js/landing-demo.js` (no HTML injection, no `window.confirm()`, `redirect: 'error'` on fetches). Remaining: confirm zero CSP console warnings in Chromium. |
| 4 | **Functionality (Links, Buttons, Demo)** | 4 / 10 | **9 / 10** | +5 | Removed `browser-demo.html` links from `index.html`; `Live demo` triggers `startDemo()` inside `#demo` (`index.html:61,91,192`); `#demo` hash autostarts (`js/landing-demo.js:785-795`); `browser-demo.html` redirects to `index.html#demo` (`js/redirect-demo.js`); `<noscript>` fallback added (`index.html:199-209`). Remaining: `404.html:29` still links to `/Prism-Ai/browser-demo.html`. |
| 5 | **Demo Quality** | 4 / 10 | **9 / 10** | +5 | Built full 4-step walkthrough inside `#demo` (`js/landing-demo.js:449-513`): add 3 sample sources -> ask question -> cited draft with `[1][2][3]` citation-to-source highlighting -> single `"Get Windows app"` CTA + Ollama Settings note (`index.html:243-252`), Pause/Skip/Restart, progress bar, and 3 clickable prompt chips (`index.html:254-261`). |
| 6 | **UX & Conversion** | 5 / 10 | **8 / 10** | +3 | Consolidated navigation (`Home`, `Handbook`, `Get Windows app`, `My Prism`, `Sample mode`, `Live demo`), removed duplicate browser-demo section, kept hero preview cards interactive (`index.html:118-174`). Remaining: fix `561px-640px` `.header-actions` `gap: 0` (`css/styles.css:3042`) and add dialog backdrop click-to-close + focus restoration. |
| 7 | **Accessibility (WCAG 2.2 AA)** | 6 / 10 *(unverified)* | **7 / 10** *(unverified)* | +1 | Contrast tokens verified `>= 5.89:1` dark and `>= 6.39:1` light; `role="progressbar"`, `role="log"`, `aria-live`, keyboard Enter/Shift+Enter, focus rings, and `prefers-reduced-motion` implemented. **Below 8:** desktop/hero micro-labels in `css/styles.css:210,264,2424,2582,2729,2740,2775,2794,2815` (`0.62rem-0.69rem`) are under `12px`; `<dialog>` backdrop close & focus return missing; **runtime `axe-core` and keyboard sweep unverified**. |
| 8 | **Performance & Mobile** | 6 / 10 *(unverified)* | **7 / 10** *(unverified)* | +1 | Switched `overflow-x` to `clip` (`css/styles.css:56`), removed non-GPU `background-position` drift & `blur(8px)` pseudo-layer, kept mobile header actions accessible at `<=560px` (`css/styles.css:3164-3189`). **Below 8:** `.header-actions { gap: 0 }` at `max-width: 640px` (`css/styles.css:3042`) crowds header buttons between `561px-640px`; **Lighthouse mobile/desktop CWV unverified**. |
| 9 | **SEO & Sharing** | 7 / 10 | **8 / 10** | +1 | Added `SoftwareApplication` Schema.org JSON-LD (`index.html:24-35`), marked `browser-demo.html` `noindex` with canonical `#demo` (`browser-demo.html`), removed `browser-demo.html` from `sitemap.xml`, added canonical/description/referrer meta on `privacy-policy.html` & `terms-of-service.html`. |
| 10 | **Animations & Polish** | 6 / 10 *(unverified)* | **7 / 10** *(unverified)* | +1 | Implemented GPU-only keyframes (`prism-msg-in`, `prism-source-in`, `prism-cursor-blink`) and `scaleX` progress fill (`css/styles.css:3675-3680`); replaced `left` hover transition with `transform: translateX` (`css/styles.css:2856-2869`). **Below 8:** light-theme color polish on lower cards & SVG/code contrast check needed, interactive prompt chips & typing micro-timing can be smoother, and **60fps runtime unverified**. |

---

## Areas Still Scoring Below 8 / 10 (Target for Phase 5 Round 2 + Phase 6/7)

1. **Accessibility (`7 / 10`):**
   - Raise sub-`12px` (`0.62rem-0.69rem`) landing typography in `css/styles.css` (`lines 210, 264, 2424, 2582, 2729, 2740, 2775, 2794, 2815`) to readable `>= 0.75rem` (`12px`) sizes.
   - Add click-backdrop dismissal and focus-return to the triggering element on `<dialog id="ollama-settings-dialog">` in `js/landing-demo.js`.
   - Fix `security.html:54` (`index.html#demo`) and `404.html:29` (`/Prism-Ai/index.html#demo`), and run full `axe-core` + keyboard checks in Phase 6.
2. **Performance & Mobile (`7 / 10`):**
   - Fix `.landing-page .header-actions { gap: 0; }` (`css/styles.css:3042`) so `561px-640px` viewports keep spacing between `Sample mode`, `Theme`, and `Live demo`, and inspect `320px-390px` horizontal overflow (`scrollWidth <= innerWidth`).
   - Run Lighthouse desktop & mobile audits in Phase 6.
3. **Animations & Polish (`7 / 10`):**
   - Polish light-theme parity across lower sections (`.shell-header`, `.hero-flow-pill`, `.info-card`, `.code-block-wrap`, `.doc-tile`, `#demo` cards) and `404.html`, refine step/typing animation pacing, and profile 60fps compositor performance in Phase 7.
