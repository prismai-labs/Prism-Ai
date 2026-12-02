"""Guard the /demo/ entry point so it cannot drift back into a second app copy."""

from __future__ import annotations

import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STUB = ROOT / "demo" / "index.html"
WORKSPACE = ROOT / "index.html"


class DemoRedirectStubTest(unittest.TestCase):
    """The nested path must forward visitors instead of hosting a stale duplicate."""

    @classmethod
    def setUpClass(cls) -> None:
        cls.page = STUB.read_text(encoding="utf-8")
        cls.workspace = WORKSPACE.read_text(encoding="utf-8")

    def test_stub_points_at_the_canonical_workspace(self) -> None:
        self.assertRegex(
            self.page,
            r'<meta http-equiv="refresh" content="0;\s*url=\.\./index\.html">',
            "demo/index.html must redirect to the root workspace",
        )
        self.assertIn(
            '<a href="../index.html">Open the Prism AI workspace</a>',
            self.page,
            "the redirect needs a visible fallback link for visitors and crawlers",
        )

    def test_stub_keeps_search_and_sharing_metadata(self) -> None:
        self.assertIn(
            'rel="canonical" href="https://prismai-labs.github.io/Prism-Ai/"', self.page
        )
        self.assertIn('name="referrer" content="strict-origin-when-cross-origin"', self.page)
        self.assertIn(
            'rel="icon" type="image/svg+xml" href="../assets/images/prism-mark.svg"', self.page
        )
        self.assertIn("<title>", self.page)

    def test_stub_carries_a_restrictive_policy(self) -> None:
        self.assertIn("Content-Security-Policy", self.page)
        self.assertIn("default-src 'self'", self.page)
        self.assertIn("script-src 'none'", self.page)
        self.assertIn("object-src 'none'", self.page)
        self.assertIn("base-uri 'self'", self.page)
        self.assertIn("form-action 'none'", self.page)
        self.assertNotIn("'unsafe-inline'", self.page)
        self.assertNotIn("frame-ancestors", self.page)

    def test_stub_is_not_a_second_application_copy(self) -> None:
        self.assertNotIn("<script", self.page.lower())
        self.assertNotIn("demo.js", self.page)
        self.assertNotIn("demo-tour.js", self.page)
        self.assertNotIn('id="nav"', self.page)
        self.assertNotIn('id="connectionBadge"', self.page)
        self.assertNotIn('id="composerStatus"', self.page)
        self.assertNotIn('maxlength="10000"', self.page)
        self.assertNotIn("<style", self.page.lower())

    def test_stub_stays_small_enough_to_remain_a_redirect(self) -> None:
        size = STUB.stat().st_size
        self.assertLess(size, 3000, f"demo/index.html grew to {size} bytes; it should stay a stub")

    def test_redirect_target_renders_the_live_workspace(self) -> None:
        self.assertIn('id="nav"', self.workspace)
        self.assertIn('id="connectionBadge"', self.workspace)
        links = re.findall(r'<a\b[^>]*\bhref="([^"]+)"[^>]*>', self.page)
        for href in links:
            if href.startswith("http"):
                continue
            self.assertTrue(
                (STUB.parent / href).resolve().is_file(),
                f"the redirect page links to a missing file: {href}",
            )


if __name__ == "__main__":
    unittest.main()
