"""Guard the unified Prism website routes and self-contained browser previews."""

from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class UnifiedWebsiteRoutesTest(unittest.TestCase):
    def test_old_website_and_demo_directories_are_gone(self) -> None:
        self.assertFalse((ROOT / "website").exists())
        self.assertFalse((ROOT / "demo").exists())

    def test_main_site_and_interactive_demo_are_distinct_routes(self) -> None:
        home = (ROOT / "index.html").read_text(encoding="utf-8")
        demo = (ROOT / "browser-demo.html").read_text(encoding="utf-8")
        self.assertIn('href="browser-demo.html"', home)
        self.assertNotIn('href="browser-demo.html#demo"', home)
        self.assertIn('id="main-content"', home)
        self.assertIn('href="css/prism-home.css"', home)
        self.assertIn('id="view"', demo)
        self.assertIn('<script src="demo.js" defer></script>', demo)
        self.assertIn('<script src="demo-tour.js" defer></script>', demo)
        self.assertNotIn('id="connectionBadge"', home)

    def test_promoted_chat_studio_pages_load_root_assets(self) -> None:
        for page in ("login.html", "workspace.html"):
            text = (ROOT / page).read_text(encoding="utf-8")
            self.assertIn('href="css/styles.css"', text)
            self.assertIn('href="assets/images/prism-mark.svg"', text)
        self.assertIn('src="js/login.js"', (ROOT / "login.html").read_text(encoding="utf-8"))
        self.assertIn('src="js/workspace.js"', (ROOT / "workspace.html").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
