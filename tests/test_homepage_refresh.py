"""Regression contracts for the unified Prism AI homepage and embedded demo."""

from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class HomepageRefreshTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.html = (ROOT / "index.html").read_text(encoding="utf-8")
        cls.css = (ROOT / "css/styles.css").read_text(encoding="utf-8")
        cls.js = (ROOT / "js/landing.js").read_text(encoding="utf-8")
        cls.demo_js = (ROOT / "js/landing-demo.js").read_text(encoding="utf-8")

    def test_header_uses_the_canonical_prism_mark_and_clear_navigation(self) -> None:
        self.assertIn('src="assets/images/prism-mark.svg"', self.html)
        self.assertIn('class="site-brand-mark"', self.html)
        self.assertIn('aria-label="Primary navigation"', self.html)
        self.assertIn('aria-controls="site-primary-nav"', self.html)
        self.assertIn('aria-expanded="false"', self.html)
        self.assertIn('>Home</a>', self.html)
        self.assertIn('>Handbook</a>', self.html)
        self.assertIn('>Get Windows app</a>', self.html)
        self.assertIn('>My Prism</a>', self.html)
        self.assertIn('id="connectionBadge"', self.html)
        self.assertIn('position: sticky', self.css)
        self.assertIn('.site-header.is-scrolled .site-header-inner', self.css)

    def test_hero_has_in_page_live_demo_action_and_windows_action(self) -> None:
        self.assertIn('hero-primary-cta', self.html)
        self.assertIn('data-start-demo', self.html)
        self.assertIn('Live demo', self.html)
        self.assertNotIn('href="browser-demo.html"', self.html)
        self.assertIn('hero-secondary-cta', self.html)
        self.assertIn('href="#windows-download"', self.html)
        self.assertIn('class="hero-highlights"', self.html)
        self.assertIn('class="headline-accent"', self.html)
        self.assertIn('class="workspace-preview-panel"', self.html)
        self.assertIn('global.startDemo = startDemo', self.demo_js)

    def test_hero_and_demo_have_gpu_friendly_motion_styles(self) -> None:
        for animation in ("prism-hero-rise", "prism-msg-in", "prism-source-in", "prism-cursor-blink"):
            with self.subTest(animation=animation):
                self.assertIn(f"@keyframes {animation}", self.css)
        self.assertIn("html.prism-motion-ready .prism-reveal", self.css)
        self.assertIn("prefers-reduced-motion: reduce", self.css)

    def test_scroll_reveal_has_a_reduced_motion_and_browser_fallback(self) -> None:
        self.assertIn("IntersectionObserver", self.js)
        self.assertIn('prism-motion-ready', self.js)
        self.assertIn('is-visible', self.js)
        self.assertIn('prefers-reduced-motion: reduce', self.js)

    def test_mobile_header_keeps_actions_accessible_without_crowding(self) -> None:
        self.assertIn("@media (max-width: 1100px)", self.css)
        self.assertIn("grid-template-columns: minmax(0, 1fr) auto auto", self.css)
        self.assertIn(".site-nav.is-open", self.css)
        self.assertIn("@media (max-width: 560px)", self.css)


if __name__ == "__main__":
    unittest.main()
