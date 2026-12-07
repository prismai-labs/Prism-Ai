"""Contracts for the published GitHub Pages surface: links, sitemap, logo, a11y."""

from __future__ import annotations

import re
import unittest
import xml.etree.ElementTree as ElementTree
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://prismai-labs.github.io/Prism-Ai/"
PAGES = ("index.html", "browser-demo.html", "login.html", "workspace.html", "docs/index.html", "security.html", "404.html")
EXTERNAL_IMAGE_HOSTS = ("raw.githubusercontent.com", "cdn.", "unpkg.com", "jsdelivr", "dudesquad999")


def read(relative: str) -> str:
    return (ROOT / relative).read_text(encoding="utf-8")


class PagesLinkTest(unittest.TestCase):
    """Pages serves .md as plain text, so no published page may link to one."""

    def test_no_published_page_links_to_a_markdown_file(self) -> None:
        sources = {name: read(name) for name in PAGES}
        sources["demo.js"] = read("demo.js")
        pattern = re.compile(r'href="([^"]*\.md(?:#[^"]*)?)"', re.IGNORECASE)
        offenders = []
        for name, text in sources.items():
            for href in pattern.findall(text):
                if href.startswith(("https://", "http://")):
                    continue
                offenders.append(f"{name} -> {href}")
        self.assertEqual(offenders, [], "published pages must link to rendered docs, not raw .md files")

    def test_handbook_links_use_the_github_renderer(self) -> None:
        for name in ("demo.js", "404.html", "security.html"):
            with self.subTest(page=name):
                text = read(name)
                for href in re.findall(r'href="([^"]*\.md[^"]*)"', text):
                    self.assertTrue(
                        href.startswith("https://github.com/prismai-labs/Prism-Ai/blob/"),
                        f"{name} links to {href} instead of a rendered GitHub page",
                    )

    def test_new_tab_links_stay_safe(self) -> None:
        for name in PAGES:
            with self.subTest(page=name):
                text = read(name)
                for anchor in re.findall(r"<a\b[^>]*target=\"_blank\"[^>]*>", text):
                    self.assertIn('rel="noopener noreferrer"', anchor)


class SitemapTest(unittest.TestCase):
    def setUp(self) -> None:
        self.tree = ElementTree.parse(ROOT / "sitemap.xml")
        self.namespace = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        self.entries = self.tree.getroot().findall("sm:url", self.namespace)

    def test_every_entry_declares_a_lastmod(self) -> None:
        self.assertTrue(self.entries, "the sitemap should list at least one URL")
        for entry in self.entries:
            loc = entry.find("sm:loc", self.namespace).text
            lastmod = entry.find("sm:lastmod", self.namespace)
            self.assertIsNotNone(lastmod, f"{loc} is missing lastmod")
            self.assertRegex(lastmod.text or "", r"^\d{4}-\d{2}-\d{2}$", f"{loc} has an invalid lastmod")

    def test_every_sitemap_url_exists_in_the_repository(self) -> None:
        for entry in self.entries:
            loc = entry.find("sm:loc", self.namespace).text
            self.assertTrue(loc.startswith(BASE), f"{loc} is outside the published site")
            relative = loc[len(BASE):] or "index.html"
            target = ROOT / relative
            if relative.endswith("/"):
                target = target / "index.html"
            self.assertTrue(target.is_file(), f"sitemap URL has no file: {loc}")

    def test_sitemap_does_not_list_the_error_page(self) -> None:
        locations = [entry.find("sm:loc", self.namespace).text for entry in self.entries]
        self.assertFalse([loc for loc in locations if "404" in loc], "404.html must not be in the sitemap")


class LogoTest(unittest.TestCase):
    def test_logo_references_resolve_to_local_files(self) -> None:
        sources = {name: read(name) for name in PAGES}
        sources["demo.js"] = read("demo.js")
        pattern = re.compile(r'(?:src|href)="([^"]+\.(?:svg|png|jpg|jpeg|webp))"')
        checked = 0
        for name, text in sources.items():
            for reference in pattern.findall(text):
                if reference.startswith(("http://", "https://", "data:")):
                    self.assertNotIn(
                        "raw.githubusercontent.com", reference, f"{name} loads a remote asset"
                    )
                    continue
                if reference.startswith("/Prism-Ai/"):
                    target = ROOT / reference[len("/Prism-Ai/"):]
                else:
                    target = (ROOT / name).parent / reference
                self.assertTrue(target.resolve().is_file(), f"{name} references a missing asset: {reference}")
                checked += 1
        self.assertGreater(checked, 0, "expected the pages to reference local assets")

    def test_logo_is_never_loaded_from_an_external_host(self) -> None:
        image_reference = re.compile(r'(?:src|srcset)="([^"]+)"', re.IGNORECASE)
        for name in (*PAGES, "demo.js"):
            text = read(name).lower()
            for reference in image_reference.findall(text):
                if not re.search(r"\.(?:svg|png|jpe?g|webp)(?:[?#, ]|$)", reference):
                    continue
                for host in EXTERNAL_IMAGE_HOSTS:
                    self.assertNotIn(host, reference, f"{name} must not load an image from {host}")

    def test_favicon_and_social_preview_are_local_and_exist(self) -> None:
        for name in ("index.html", "docs/index.html"):
            with self.subTest(page=name):
                text = read(name)
                icon = re.search(r'rel="icon"[^>]*href="([^"]+)"', text)
                self.assertIsNotNone(icon)
                self.assertTrue(((ROOT / name).parent / icon.group(1)).resolve().is_file(), "favicon is missing")
                for meta in re.findall(r'<meta (?:property|name)="(?:og:image|twitter:image)" content="([^"]+)"', text):
                    self.assertTrue(meta.startswith(BASE), f"social image must be hosted with the site: {meta}")
                    local = meta[len(BASE):]
                    self.assertTrue((ROOT / local).is_file(), f"social preview image is missing: {local}")

    def test_logo_appears_in_the_chat_surfaces(self) -> None:
        demo = read("demo.js")
        self.assertIn('class="msg-avatar"', demo, "assistant messages should show the Prism mark")
        self.assertIn('class="empty-mark"', demo, "the chat empty state should show the Prism mark")
        for name in ("404.html",):
            with self.subTest(page=name):
                text = read(name)
                self.assertIn("prism-mark.svg", text, f"{name} should show the Prism mark")
                match = re.search(r"<img[^>]*prism-mark\.svg[^>]*>", text)
                self.assertIsNotNone(match)
                self.assertIn('alt="Prism AI logo"', match.group(0), "the logo needs meaningful alt text")
                self.assertIn("width=", match.group(0), "the logo needs explicit dimensions")

    def test_decorative_avatars_are_hidden_from_assistive_technology(self) -> None:
        demo = read("demo.js")
        avatar = re.search(r'<img class="msg-avatar"[^>]*>', demo)
        self.assertIsNotNone(avatar)
        self.assertIn('alt=""', avatar.group(0))
        self.assertIn('aria-hidden="true"', avatar.group(0))


class AccessibilityContractTest(unittest.TestCase):
    def test_pages_declare_language_and_viewport(self) -> None:
        for name in PAGES:
            with self.subTest(page=name):
                text = read(name)
                self.assertRegex(text, r'<html lang="en"')
                self.assertIn('name="viewport"', text)

    def test_landmarks_and_skip_links_exist(self) -> None:
        for name in ("index.html", "browser-demo.html", "login.html", "workspace.html", "docs/index.html", "404.html"):
            with self.subTest(page=name):
                self.assertIn("<main", read(name), "each page needs a main landmark")
        for name in ("index.html", "browser-demo.html", "login.html", "workspace.html"):
            with self.subTest(page=name):
                self.assertIn('class="site-skip-link"', read(name), "pages need a skip link")
        for name in ("404.html",):
            with self.subTest(page=name):
                self.assertIn('class="skip"', read(name), "pages need a skip link")

    def test_consolidated_routes_are_self_contained(self) -> None:
        self.assertFalse((ROOT / "website").exists(), "the old website directory should be consolidated")
        self.assertFalse((ROOT / "demo").exists(), "the redirect-only demo directory should be removed")
        landing = read("index.html")
        browser_demo = read("browser-demo.html")
        self.assertIn('src="js/landing-demo.js"', landing)
        self.assertIn('id="demo"', landing)
        self.assertIn('url=index.html#demo', browser_demo)
        self.assertIn('href="css/styles.css"', read("login.html"))
        self.assertIn('src="js/workspace.js"', read("workspace.html"))

    def test_no_javascript_message_is_present(self) -> None:
        for name in ("index.html", "docs/index.html"):
            with self.subTest(page=name):
                text = read(name)
                self.assertIn("<noscript>", text)
                self.assertRegex(
                    re.sub(r"\s+", " ", text),
                    r"Enable JavaScript to use (this|the) interactive browser demo",
                    "the no-script message should explain what is missing",
                )

    def test_chat_log_is_announced_politely(self) -> None:
        demo = read("demo.js")
        self.assertIn('role="log"', demo)
        self.assertIn('aria-live="polite"', demo)
        self.assertIn('aria-relevant="additions"', demo)
        self.assertIn('aria-label="Conversation"', demo)
        home = read("index.html")
        self.assertIn('role="log"', home)
        self.assertIn('aria-live="polite"', home)

    def test_interactive_controls_have_accessible_names(self) -> None:
        demo = read("demo.js")
        self.assertIn('aria-label="Copy message ${index + 1}"', demo)
        self.assertIn("Jump to latest message", demo)
        self.assertIn('aria-label="Send message"', read("index.html"))
        self.assertIn('aria-label="Send message"', read("docs/index.html"))

    def test_reduced_motion_and_focus_styles_exist(self) -> None:
        css = read("demo.css")
        self.assertIn("@media (prefers-reduced-motion: reduce)", css)
        self.assertIn(":focus-visible", css)
        self.assertIn(".messages:focus-visible", css, "the conversation log should show a focus ring")

    def test_chat_survives_narrow_viewports(self) -> None:
        css = read("demo.css")
        self.assertIn("@media (max-width: 480px)", css)
        self.assertIn("max-width: calc(100vw - 32px)", css, "the jump control must fit a 320px viewport")

    def test_decorative_layers_cannot_widen_the_page(self) -> None:
        css = read("demo.css")
        self.assertRegex(
            css,
            r"\.main\s*\{[^}]*overflow-x:\s*clip",
            "the ambient glow pseudo-elements must be clipped so the page never scrolls sideways",
        )

    def test_narrow_landing_buttons_cannot_overflow(self) -> None:
        css = read("demo.css")
        marker = "@media (max-width: 760px) {\n  .landing-actions > * {"
        self.assertIn(marker, css, "stacked landing calls to action need a narrow-width rule")
        section = css.split(marker, 1)[1][:600]
        self.assertIn("min-width: 0", section)
        self.assertIn("box-sizing: border-box", section, "width: 100% plus padding overflowed at 320px")


    def test_composer_documents_the_keyboard_shortcut(self) -> None:
        page = read("index.html")
        self.assertIn(
            "Enter sends. Shift+Enter inserts a newline.",
            page,
            "the composer in index.html should tell people how the send shortcut works",
        )



if __name__ == "__main__":
    unittest.main()
