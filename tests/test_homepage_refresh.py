"""Regression contracts for the redesigned Prism AI marketing homepage."""

from __future__ import annotations

import json
import re
import unittest
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class HomepageRefreshTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.html = (ROOT / "index.html").read_text(encoding="utf-8")
        cls.css = (ROOT / "css/prism-home.css").read_text(encoding="utf-8")

    def test_brand_and_navigation_use_the_prism_identity(self) -> None:
        self.assertIn('src="assets/images/prism-mark.svg"', self.html)
        self.assertIn('src="assets/identity/prism-mark-aurora.svg"', self.html)
        self.assertIn('aria-label="Primary navigation"', self.html)
        self.assertIn('aria-controls="site-primary-nav"', self.html)
        self.assertIn('aria-expanded="false"', self.html)
        self.assertIn('href="browser-demo.html"', self.html)
        self.assertIn('class="site-skip-link skip-link"', self.html)

    def test_hero_has_clear_install_and_demo_actions(self) -> None:
        self.assertIn("Research first.", self.html)
        self.assertIn('class="button button-primary hero-primary-cta"', self.html)
        self.assertIn('class="button button-secondary hero-secondary-cta"', self.html)
        self.assertIn("v3.2.0-windows-setup-2", self.html)
        self.assertIn("class=" + '"hero-highlights"', self.html)
        self.assertIn('class="workspace-preview-panel"', self.html)

    def test_product_story_is_grounded_in_the_two_apps(self) -> None:
        for term in ("Prism Chat", "Prism Studio", "Ollama", "BibTeX", "Tectonic"):
            with self.subTest(term=term):
                self.assertIn(term, self.html)
        self.assertIn("separate AI settings", self.html)
        self.assertIn("Sample mode", self.html)
        self.assertIn("No live web search", self.html)

    def test_privacy_explains_local_and_cloud_boundaries(self) -> None:
        self.assertIn("sent directly to the Ollama server address you configure", self.html)
        self.assertIn("sent to the Gemini, Anthropic or OpenAI endpoint", self.html)
        self.assertIn("does not mean every workflow is offline", self.html)
        self.assertNotIn("100% private", self.html.lower())
        self.assertNotIn("no data ever leaves", self.html.lower())

    def test_download_verification_and_helper_are_explicit(self) -> None:
        manifest = json.loads((ROOT / "release-manifest.json").read_text(encoding="utf-8"))
        self.assertIn(manifest["sha256"], self.html)
        self.assertIn("Checksum matches the published digest.", self.html)
        self.assertIn("Get-FileHash", self.html)
        self.assertRegex(self.html, r"raw\.githubusercontent\.com/prismai-labs/Prism-Ai/[0-9a-f]{40}/scripts/install\.ps1")
        self.assertIn("Get-Content -LiteralPath $script", self.html)
        self.assertIn("Review the script before choosing to run it", self.html)

    def test_metadata_and_structured_data_are_present(self) -> None:
        self.assertIn('rel="canonical" href="https://prismai-labs.github.io/Prism-Ai/"', self.html)
        self.assertIn('property="og:url"', self.html)
        self.assertIn('name="twitter:card" content="summary_large_image"', self.html)
        self.assertIn('"@type":"Organization"', self.html)
        self.assertIn('"@type":"WebSite"', self.html)
        self.assertIn('"@type":"SoftwareApplication"', self.html)

    def test_responsive_accessible_and_reduced_motion_styles_exist(self) -> None:
        for token in ("@media(max-width:760px)", "@media(max-width:480px)", "@media(prefers-reduced-motion:reduce)", ":focus-visible", ".menu-toggle"):
            with self.subTest(token=token):
                self.assertIn(token, self.css)
        self.assertIn("scroll-padding-top", self.css)
        self.assertIn("min-height:48px", self.css)

    def test_homepage_markup_is_balanced(self) -> None:
        class Counter(HTMLParser):
            def __init__(self) -> None:
                super().__init__()
                self.stack: list[str] = []
                self.void = {"area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"}

            def handle_starttag(self, tag: str, attrs) -> None:
                if tag not in self.void:
                    self.stack.append(tag)

            def handle_endtag(self, tag: str) -> None:
                if tag in self.void:
                    return
                if not self.stack or self.stack[-1] != tag:
                    raise AssertionError(f"unbalanced closing tag: {tag}")
                self.stack.pop()

        parser = Counter()
        parser.feed(self.html)
        self.assertEqual(parser.stack, [])


if __name__ == "__main__":
    unittest.main()
