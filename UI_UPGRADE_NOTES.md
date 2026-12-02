# Prism AI UI Upgrade Notes

## Status

- Phase 1 complete and approved.
- Branch: `ui-upgrade`
- No commits or push.

## Approved direction

- Primary CTA: Try the browser demo. Secondary action: View on GitHub.
- Windows releases remain available in the comparison/get-the-product section.
- Primary audience: researchers, students, and technical writers.
- Visual direction: dark-first, restrained indigo/violet accent, calm and tool-focused.
- Browser preview remains clearly separate from the full Windows applications.
- No fabricated proof, metrics, testimonials, badges, or release claims.
- The latest Phase 3.5 status below supersedes earlier historical score tables and CTA descriptions.

## Decisions

- Use a text wordmark until a real logo is supplied.
- Use a self-hosted Inter WOFF2 only after it is explicitly approved and licensed.
- Use verified v3.1.0 screenshots only; existing v7.1 images remain clearly labeled previews.
- Keep live Ollama behavior separate from sample-mode copy.

## Open placeholders

- [REPLACE: real logo]
- [REPLACE: real security contact]
- [REPLACE: verified Windows 3.1.0 screenshots]
- [REPLACE: final Windows download URL if it differs from GitHub Releases]
- Optional: a genuine, permissioned testimonial, only if one is available. The landing page intentionally shows none.

## Phase 2

- Established additional token names for z-index and exact motion durations.
- Added selection, caret, scrollbar, tooltip, secondary/ghost/loading states, toggle, kbd, popover, mobile touch targets, and print styles.
- Preserved the existing light/dark themes and reduced-motion behavior.
- No font file was added; font selection remains system-first until a licensed self-hosted WOFF2 is approved.

### Phase 2 definition of done

- PASS - design tokens and components exist.
- PASS - both themes preserve their existing accessible contrast selections.
- PASS - no external font/CDN asset was added.
- PASS - CSP, JavaScript syntax, runtime tests, repository references, and theme contract pass.
- PENDING - full all-pages contrast and component audit remains for Phase 7.

## Phase 3

- Replaced the workspace home view with outcome-led landing content.
- Added an embedded sample-project start, benefits, three-step workflow, privacy section, demo/Windows comparison, FAQ, and closing CTA.
- Added a dedicated Security and Privacy page and friendly 404 page.
- Added a mobile dismissible download prompt that reserves content space.
- Corrected the roadmap's browser-demo description.

### Phase 3 definition of done

- PASS - one primary Windows download action is prominent in the landing view.
- PASS - embedded demo start, benefits, workflow, privacy, comparison, FAQ, and closing CTA exist.
- PASS - dedicated Security and Privacy and friendly 404 pages exist.
- PASS - mobile CTA is dismissible and 44 px target rules are applied.
- PASS - CSP, JavaScript syntax, 33 unit/runtime tests, and repository references pass.
- PENDING - real mobile/desktop visual verification and Core Web Vitals measurement move to later phases.

## Phase 3.5 quality pass

- Replaced the public Home shell behavior with a public navigation and hero layout.
- Added a preview built from the real demo's project, prompt, response, and sample/AI status concepts.
- Added exact security/privacy wording for local storage, Ollama context limits, remote consent, and loopback/remote schemes.
- Removed the visible testimonial placeholder and kept only the real status/proof information.
- Added FAQ objections for cost, offline use, Ollama, platform support, and demo-versus-app differences.
- Added a useful public footer and root-aware 404 metadata.
- Changed the font declaration to the system stack; no font file was added.

### Phase 3.5 re-score - round 1

| Area | Before | After | Applied fix |
|---|---:|---:|---|
| Clarity | 5 | 8 | Added audience, app-scope, public navigation, and outcome headline. |
| Visual polish | 5 | 7 | Added a public layout and real-demo preview; app-shell remnants remain outside the landing route. |
| Hierarchy | 5 | 8 | Separated public Home from sidebar/top/panel and made Windows download primary. |
| Typography | 4 | 7 | Removed the Inter assumption and increased mobile and landing component control sizes; duplicate CSS still remains. |
| Copy | 5 | 8 | Tightened headline, privacy, FAQ, and demo/Windows wording. |
| Mobile | 5 | 7 | Added public mobile nav, preview stacking, 44 px targets, and dismissal clearance; real 320 px/keyboard verification remains. |
| Accessibility | 5 | 7 | Added public landmarks, skip navigation on subpages, semantic FAQ/footer, and sticky clearance; full keyboard and focus audit remains. |
| Performance | 6 | 7 | Kept the no-framework architecture, but dynamic render and duplicate CSS remain. |
| Honesty | 8 | 9 | Removed the visible testimonial placeholder and kept every preview/status claim explicit. |
| Security of rendering | 7 | 8 | Added exact privacy copy and retained escaping/URL validation; legacy dynamic `innerHTML` remains an implementation cleanup item. |

Round-1 items below 9: visual polish, typography, mobile, accessibility, performance, and rendering security. The remaining fixes require deeper CSS consolidation and browser-code refactoring rather than more copy.

### Phase 3.5 re-score - round 2

| Area | Round 1 | Round 2 | Specific remaining fix |
|---|---:|---:|---|
| Visual polish | 7 | 8 | Consolidate legacy and modern CSS layers to remove small inconsistencies. |
| Typography | 7 | 8 | Remove superseded 10-12 px UI declarations and duplicate type stacks. |
| Mobile | 7 | 8 | Verify 320 px and keyboard composer overlap on a real browser; keep CTA clearance. |
| Accessibility | 7 | 8 | Complete visible focus/sticky nav/dialog/palette checks in real browser and keyboard runs. |
| Performance | 7 | 7 | Split or reserve dynamic content and remove duplicate CSS; take real Lighthouse/Core Web Vitals measurements. |
| Security of rendering | 8 | 8 | Refactor legacy `innerHTML` for project/modal/search rendering into DOM/text nodes. |

The weakest remaining area is performance/real-browser verification. A static pass cannot establish Lighthouse, LCP, INP, CLS, or 4x-CPU results. Rendering security remains below 9 until untrusted dynamic content is rendered without HTML-string assembly.

Real-device checks still needed:
- 320 px, 390 px, 768 px, 1024 px, 1440 px, and 1920 px in dark and light.
- 200% zoom and keyboard-only navigation.
- Sticky CTA, bottom composer, dialog focus, mobile drawer, and reduced-motion behavior.

Supplied assets still needed:
- Real logo or approval of the text wordmark.
- Verified Windows 3.1.0 screenshots with private data removed.
- A real licensed testimonial only if available.
- A real private security contact.
- Confirmation that GitHub Releases `/latest` is the canonical download route.

### Before/after copy

| Before | After |
|---|---|
| From research question to finished document. | Turn research into a finished draft. |
| Organize questions, notes, conversations, and drafts in a Windows research and writing workspace. | For researchers, students, and technical writers: organize a question, compare perspectives, and draft in one Windows workspace. |
| The demo runs in your browser. No account or sign-up. | The demo runs in your browser. No account needed; live Ollama is optional. |
| Reach the useful part in under a minute. | Start with a guided sample project. |
| START WITH A SAMPLE PROJECT | FICTIONAL SAMPLE PROJECT |
| Keep the work connected. | Keep the next step clear. |
| Organize the question | Keep research together |
| Keep projects, conversations, tasks, source notes, and Markdown drafts together. | Organize projects, conversations, tasks, and Markdown drafts in one workspace. |
| Examine alternatives | Compare useful perspectives |
| Browser proof: assemble a brief without a model or account. | Browser proof: the brief is assembled without a model or source search. |
| Three steps from prompt to draft. | Three steps from question to draft. |
| Know what stays here and what leaves. | Know what stays in this browser. |
| Try the preview or use the Windows applications. | See what the demo includes. |
| Before you get started. | Common questions. |
| Move the work forward in Prism AI. | Get Prism AI for Windows. |

## Phase 3.7 quality and polish pass

- Fixed the mobile download prompt's containing-block bug by removing the public landing wrapper animation; it is now fixed to the viewport on mobile.
- Fixed desktop landing scroll lock: the app-shell `body { overflow: hidden; }` default is overridden on the public landing with vertical scrolling enabled and horizontal overflow contained.
- Added bottom scroll clearance for the mobile prompt and verified keyboard focus no longer intersects it through the footer.
- At extremely narrow effective widths (240 CSS px and below), hide the tall sticky prompt, keep the download action in the top navigation, and allow content to wrap without horizontal page overflow.
- Made the public navigation responsive, gave its theme control a 44 by 44 CSS px target, and raised small landing labels to 14 px.
- Consolidated the two reduced-motion blocks without changing the reduced-motion behavior.
- Corrected the 404 page's repository-root paths, including its stylesheet; replaced relative links that failed from nested 404 URLs.
- Corrected the banner's extension to `.jpg` to match its JPEG bytes. The existing file is 380,314 bytes and 1792 by 592; no second image was added.
- Updated the Open Graph and Twitter image URLs and the release-readiness check for the corrected banner path.
- Repaired stale GitHub owner links in `docs/index.html`.
- Kept security copy aligned with the implementation: local-storage keys, 48,000-character conversation context, up to 8,000 characters of draft context, loopback-only HTTP, remote HTTP rejection, and fresh consent for remote HTTPS.
- No testimonials, customer counts, product logos, badges, prices, or performance claims were invented. The sample preview remains labeled as scripted and does not search for sources.

### Phase 3.7 re-score - round 1

| Area | Score | Evidence or remaining issue |
|---|---:|---|
| Clarity | 9 | Outcome-led, seven-word headline; Windows download is the primary CTA and browser demo is secondary. |
| Visual polish | 8 | Landing hierarchy is clear; final phone/browser rendering still needs owner-device review. |
| Hierarchy | 9 | Nav, hero, preview, sections, and repeated download path have consistent ordering. |
| Typography | 8 | Public microcopy was enlarged; system stack remains pending a licensed-font decision. |
| Copy | 9 | Product and demo boundaries, setup, offline, pricing, and platform questions are answered plainly. |
| Mobile | 8 | Fixed prompt and overflow were improved; keyboard focus still needed a full navigation check. |
| Accessibility | 8 | 44 px controls and reduced motion are present; focus obstruction needed actual keyboard verification. |
| Performance | 8 | No external assets are needed; Core Web Vitals and Lighthouse were not measured. |
| Honesty | 10 | Sample behavior, privacy flows, and unverified installation requirements are stated without invented proof. |
| Rendering security | 9 | Hostile AI text remains inert; user/imported fields are escaped before markup insertion. |

### Phase 3.7 re-score - round 2

| Area | Score | Applied iteration and evidence |
|---|---:|---|
| Clarity | 9 | Kept the short outcome headline and single prominent Windows action. |
| Visual polish | 9 | Refined responsive nav and preview; inspected the actual rendered landing page. |
| Hierarchy | 9 | Preserved the primary/secondary CTA distinction at desktop and mobile widths. |
| Typography | 9 | Public eyebrow, preview, and footnote labels now use 14 px; no font file was added. |
| Copy | 9 | Preserved exact scripted-demo, Ollama, and Windows-app boundaries. |
| Mobile | 9 | Browser checks found no horizontal overflow at 160, 320, 390, 768, 1024, 1440, or 1920 CSS px; sticky prompt sits at the viewport bottom at 320 and 390. |
| Accessibility | 9 | A keyboard run through the footer found no focused link obscured by the sticky prompt; theme and dismiss targets are 44 by 44 px. |
| Performance | 8 | Removed duplicate reduced-motion rules and confirmed no external fonts/CDNs; still needs Lighthouse/Core Web Vitals on a representative device. |
| Honesty | 10 | No fabricated social proof; the demo preview is explicitly fictional and scripted. |
| Rendering security | 9 | Existing hostile-output, CSP-hash, and link safety contracts pass. |

The remaining weakest area is measured performance: static/browser checks do not establish mobile LCP, INP, CLS, Lighthouse scores, or 4x-CPU frame behavior. No local Lighthouse setup was added. A real device and performance run remain required.

### Phase 3.7 verification and remaining checks

- Browser viewport/theme/reduced-motion/focus checks: completed in the integrated browser; 200% zoom was simulated with a 160 CSS px viewport rather than the browser's actual zoom control.
- `node --check demo.js`: PASS.
- `node tests/test_browser_demo_runtime.mjs`: PASS.
- `python -m unittest discover -s tests -v`: PASS, 37 tests.
- `python scripts/check_repo.py`: PASS after updating the checker to resolve GitHub Pages repository-name-prefixed paths and adding a regression test. The first run exposed the checker limitation, not broken deployed paths.
- `python scripts/check_git_history_secrets.py`: PASS; no configured credential patterns matched added lines in reachable refs. This heuristic does not guarantee all secret formats are absent.
- `python scripts/check_release_readiness.py`: PASS across 32 Markdown files after replacing em dashes in the progress notes.
- `git diff --check`: PASS.
- Real phone, desktop 200% zoom, Lighthouse/Core Web Vitals, and 4x-CPU performance profiling remain unverified.

### Items to supply or confirm

- Real logo, or keep the current text wordmark.
- Real private security contact to replace the visible placeholder in `security.html`.
- Verified Windows 3.1.0 screenshots if screenshots are desired; none are fabricated or shown.
- Confirm GitHub Releases `/latest` remains the intended Windows download destination.
- Optional permissioned testimonial if available; current page contains none.

## Latest Phase 3.5 status

- Phase 4 has not started.
- Current CTA hierarchy is demo-first: “Try the demo” is primary, “View on GitHub” is secondary, and the Windows Releases link is in the product comparison section.
- Updated the sample preview and workflow content to make the scripted demo boundary explicit; adjusted responsive layout at 240 CSS px and below.
- Kept security copy aligned with the actual browser storage and Ollama request behavior. No testimonial content was added or inspected.
- Added runtime regression coverage for valid versioned AI settings and dismissal of the mobile CTA's reserved space.

### Current verification

- PASS - `node --check demo.js`
- PASS - `node tests/test_browser_demo_runtime.mjs`
- PASS - `python -m unittest discover -s tests -v` (41 tests)
- PASS - `python scripts/check_repo.py`
- PASS - `python scripts/check_git_history_secrets.py` (heuristic scan; not proof that every secret format is absent)
- PASS - `python scripts/check_public_quotes.py` (no quote content printed)
- PASS - `git diff --check`
- PASS - Integrated-browser widths 160, 320, 390, 768, 1024, 1440, and 1920 CSS px: no document/body horizontal overflow. At 320 and 390 px the CTA dock reserves its 61 px and places the CTA in a 44 px-tall target; at 160 px the dock is hidden.
- PASS - Mouse-wheel scrolling moved the view by 650 px at 320 px width; reduced-motion emulation reduced the hero animation duration to `1e-05s`.
- NOT VERIFIED - Actual 200% browser zoom, screen-reader behavior, real phones/soft keyboards, Lighthouse/Core Web Vitals, and 4x-CPU profiling.

### Current self-review

| Area | Round 1 | Round 2 | Evidence / remaining limitation |
|---|---:|---:|---|
| Clarity | 9 | 9 | Hero states audience, outcome, and a single primary demo action. |
| Visual polish | 8 | 9 | Preview uses real demo concepts and is labeled fictional/scripted; inspected the rendered desktop hero. |
| Hierarchy | 9 | 9 | Demo CTA is primary; GitHub is secondary; Windows release path is lower on the page. |
| Typography | 8 | 9 | System font stack is retained; visible landing labels and mobile controls meet the intended readable sizing. |
| Copy | 9 | 9 | Demo, app, privacy, and AI boundaries are stated without unsupported claims. |
| Mobile | 8 | 9 | Tested seven widths and wheel scrolling; 320–390 px dock does not cover the page and its dismissal releases reserved space. |
| Accessibility | 8 | 8 | Reduced-motion and keyboard/navigation checks pass; actual screen-reader and 200% zoom checks remain. |
| Performance | 8 | 8 | No external fonts/CDNs added; Lighthouse, Core Web Vitals, and CPU-throttled profiling remain unmeasured. |
| Honesty | 10 | 10 | No fabricated testimonials, counts, badges, or performance claims; sample content is identified as fictional. |
| Rendering security | 9 | 9 | Runtime, AI-contract, CSP, and quote-validation tests pass; no quote text is printed by the checker. |

Round 1 led to the narrow-width layout adjustment and regression tests for versioned settings and mobile CTA dismissal; round 2 confirmed those behaviors. Accessibility and performance remain the weakest areas because they need real assistive technology, zoom, and device-level measurements. No additional code change is justified without that evidence.

### Remaining owner/device checks

- Test a real phone and desktop browser at 200% zoom, including the composer, sticky CTA, and focus visibility.
- Run screen-reader checks and Lighthouse/Core Web Vitals plus 4x-CPU profiling.
- Supply a real logo, verified screenshots if desired, and a private security contact; confirm the GitHub Releases download route. A permissioned testimonial is optional and none is currently shown.
