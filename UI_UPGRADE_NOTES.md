# Prism AI UI Upgrade Notes

## Status

- Phase 1 complete and approved.
- Branch: `ui-upgrade`
- No commits or push.

## Approved direction

- Primary CTA: Download for Windows.
- Primary audience: researchers, students, and technical writers.
- Visual direction: dark-first, restrained indigo/violet accent, calm and tool-focused.
- Browser preview remains clearly separate from the full Windows applications.
- No fabricated proof, metrics, testimonials, badges, or release claims.

## Decisions

- Use a text wordmark until a real logo is supplied.
- Use a self-hosted Inter WOFF2 only after it is explicitly approved and licensed.
- Use verified v3.1.0 screenshots only; existing v7.1 images remain clearly labeled previews.
- Keep live Ollama behavior separate from sample-mode copy.

## Open placeholders

- [REPLACE: real logo]
- [REPLACE: real testimonial]
- [REPLACE: real security contact]
- [REPLACE: verified Windows 3.1.0 screenshots]
- [REPLACE: final Windows download URL if it differs from GitHub Releases]

## Phase 2

- Established additional token names for z-index and exact motion durations.
- Added selection, caret, scrollbar, tooltip, secondary/ghost/loading states, toggle, kbd, popover, mobile touch targets, and print styles.
- Preserved the existing light/dark themes and reduced-motion behavior.
- No font file was added; font selection remains system-first until a licensed self-hosted WOFF2 is approved.

### Phase 2 definition of done

- PASS — design tokens and components exist.
- PASS — both themes preserve their existing accessible contrast selections.
- PASS — no external font/CDN asset was added.
- PASS — CSP, JavaScript syntax, runtime tests, repository references, and theme contract pass.
- PENDING — full all-pages contrast and component audit remains for Phase 7.

## Phase 3

- Replaced the workspace home view with outcome-led landing content.
- Added an embedded sample-project start, benefits, three-step workflow, privacy section, demo/Windows comparison, FAQ, and closing CTA.
- Added a dedicated Security and Privacy page and friendly 404 page.
- Added a mobile dismissible download prompt that reserves content space.
- Corrected the roadmap's browser-demo description.

### Phase 3 definition of done

- PASS — one primary Windows download action is prominent in the landing view.
- PASS — embedded demo start, benefits, workflow, privacy, comparison, FAQ, and closing CTA exist.
- PASS — dedicated Security and Privacy and friendly 404 pages exist.
- PASS — mobile CTA is dismissible and 44 px target rules are applied.
- PASS — CSP, JavaScript syntax, 33 unit/runtime tests, and repository references pass.
- PENDING — real mobile/desktop visual verification and Core Web Vitals measurement move to later phases.
