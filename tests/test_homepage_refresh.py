"""Regression contracts for the refreshed Prism AI marketing homepage."""

from __future__ import annotations

import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class HomepageRefreshTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.html = (ROOT / "index.html").read_text(encoding="utf-8")
        cls.css = (ROOT / "css/styles.css").read_text(encoding="utf-8")
        cls.js = (ROOT / "js/landing.js").read_text(encoding="utf-8")

    def test_header_uses_the_canonical_prism_mark_and_clear_navigation(self) -> None:
        self.assertIn('src="assets/images/prism-mark.svg"', self.html)
        self.assertIn('class="site-brand-mark"', self.html)
        self.assertIn('aria-label="Primary navigation"', self.html)
        self.assertIn('aria-controls="site-primary-nav"', self.html)
        self.assertIn('aria-expanded="false"', self.html)
        self.assertIn('href="browser-demo.html"', self.html)
        self.assertNotIn('href="browser-demo.html#demo"', self.html)
        self.assertIn('href="login.html" class="nav-link">Sign in preview', self.html)
        self.assertIn('position: sticky', self.css)
        self.assertIn('.site-header.is-scrolled .site-header-inner', self.css)

    def test_hero_has_one_primary_demo_action_and_windows_action(self) -> None:
        self.assertIn('hero-primary-cta', self.html)
        self.assertIn('Explore the interactive demo', self.html)
        self.assertIn('hero-secondary-cta', self.html)
        self.assertIn('href="#windows-download"', self.html)
        self.assertIn('class="hero-highlights"', self.html)
        self.assertIn('class="headline-accent"', self.html)
        self.assertIn('class="workspace-preview-panel"', self.html)

    def test_hero_and_preview_have_motion_styles(self) -> None:
        for animation in ("prism-hero-rise", "prism-panel-float", "prism-dot-pulse", "prism-grid-drift"):
            with self.subTest(animation=animation):
                self.assertIn(f"@keyframes {animation}", self.css)
        self.assertIn("html.prism-motion-ready .prism-reveal", self.css)
        self.assertIn("prefers-reduced-motion: reduce", self.css)

    def test_scroll_reveal_has_a_reduced_motion_and_browser_fallback(self) -> None:
        self.assertIn("IntersectionObserver", self.js)
        self.assertIn('prism-motion-ready', self.js)
        self.assertIn('is-visible', self.js)
        self.assertIn('prefers-reduced-motion: reduce', self.js)

    def test_mobile_header_does_not_force_the_full_nav_into_one_row(self) -> None:
        self.assertIn("@media (max-width: 1100px)", self.css)
        self.assertIn("grid-template-columns: minmax(0, 1fr) auto auto", self.css)
        self.assertIn(".site-nav.is-open", self.css)
        self.assertIn("@media (max-width: 390px)", self.css)
        mobile_rules = self.css[self.css.index("@media (max-width: 390px)"):]
        self.assertIn(".landing-page .header-actions", mobile_rules)
        self.assertIn("display: none", mobile_rules)


if __name__ == "__main__":
    unittest.main()
