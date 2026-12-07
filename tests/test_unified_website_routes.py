"""Guard the unified Prism website routes and embedded in-page browser demo."""

from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class UnifiedWebsiteRoutesTest(unittest.TestCase):
    def test_old_website_and_demo_directories_are_gone(self) -> None:
        self.assertFalse((ROOT / "website").exists())
        self.assertFalse((ROOT / "demo").exists())

    def test_main_site_hosts_demo_and_browser_demo_redirects(self) -> None:
        home = (ROOT / "index.html").read_text(encoding="utf-8")
        demo = (ROOT / "browser-demo.html").read_text(encoding="utf-8")
        self.assertNotIn('href="browser-demo.html"', home)
        self.assertIn('id="main-content"', home)
        self.assertIn('id="demo"', home)
        self.assertIn('id="connectionBadge"', home)
        self.assertIn('src="js/landing-demo.js"', home)
        self.assertIn('url=index.html#demo', demo)
        self.assertIn('src="js/redirect-demo.js"', demo)

    def test_promoted_chat_studio_pages_load_root_assets(self) -> None:
        for page in ("login.html", "workspace.html"):
            text = (ROOT / page).read_text(encoding="utf-8")
            self.assertIn('href="css/styles.css"', text)
            self.assertIn('href="assets/images/prism-mark.svg"', text)
        self.assertIn('src="js/login.js"', (ROOT / "login.html").read_text(encoding="utf-8"))
        self.assertIn('src="js/workspace.js"', (ROOT / "workspace.html").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
