"""Fail when a shipped HTML page has unbalanced or truncated markup.

The rest of the suite checks specific strings inside the pages. Nothing checked
that the page itself is well formed, so a truncated closing tag such as
"</html" (missing ">") shipped unnoticed. This test closes that gap.
"""

from __future__ import annotations

import unittest
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGES = ("index.html", "browser-demo.html", "login.html", "workspace.html", "docs/index.html", "security.html", "404.html")

VOID_ELEMENTS = {
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
    "meta", "param", "source", "track", "wbr",
}

# HTML allows these end tags to be omitted. Treating them as open would produce
# false failures in otherwise valid pages.
OPTIONAL_END_TAGS = {
    "p", "li", "dt", "dd", "option", "optgroup", "thead", "tbody", "tfoot",
    "tr", "td", "th", "colgroup", "rt", "rp", "caption",
}


class BalanceChecker(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.stack: list[str] = []
        self.errors: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        tag = tag.lower()
        if tag in VOID_ELEMENTS:
            return
        self.stack.append(tag)

    def handle_startendtag(self, tag: str, attrs) -> None:
        return

    def handle_endtag(self, tag: str) -> None:
        tag = tag.lower()
        if tag in VOID_ELEMENTS:
            return
        if tag in self.stack:
            # Close everything above it, matching browser error recovery.
            while self.stack:
                open_tag = self.stack.pop()
                if open_tag == tag:
                    break
        else:
            self.errors.append(f"stray closing tag </{tag}>")

    def unclosed(self) -> list[str]:
        return [tag for tag in self.stack if tag not in OPTIONAL_END_TAGS]


class HtmlWellFormednessTest(unittest.TestCase):
    def test_pages_are_balanced_and_closed(self) -> None:
        for relative in PAGES:
            with self.subTest(page=relative):
                text = (ROOT / relative).read_text(encoding="utf-8")
                checker = BalanceChecker()
                checker.feed(text)
                self.assertEqual(checker.errors, [], f"{relative} has malformed tags")
                self.assertEqual(checker.unclosed(), [], f"{relative} has unclosed tags")
                self.assertTrue(
                    text.rstrip().endswith("</html>"),
                    f"{relative} must end with a complete </html> tag",
                )

    def test_checker_detects_a_truncated_closing_tag(self) -> None:
        checker = BalanceChecker()
        checker.feed("<!doctype html><html><body><p>hi</body></html")
        self.assertEqual(checker.unclosed(), ["html"])


if __name__ == "__main__":
    unittest.main()
