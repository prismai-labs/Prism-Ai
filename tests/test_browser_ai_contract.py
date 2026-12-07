"""Contract checks for the static browser workspace's local AI integration."""

from pathlib import Path
import base64
import hashlib
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]


class BrowserAIContractTests(unittest.TestCase):
    @staticmethod
    def _contrast(first: str, second: str) -> float:
        def luminance(color: str) -> float:
            channels = [int(color[index:index + 2], 16) / 255 for index in (1, 3, 5)]
            linear = [value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4 for value in channels]
            return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]

        bright, dark = sorted((luminance(first), luminance(second)), reverse=True)
        return (bright + 0.05) / (dark + 0.05)

    def test_browser_client_uses_ollama_api_without_cloud_keys(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        self.assertIn("/api/tags", source)
        self.assertIn("/api/chat", source)
        self.assertIn("stream: true", source)
        self.assertIn("OLLAMA_ORIGINS", source)
        self.assertIn("aiStorageKey", source)
        self.assertNotIn("apiKey:", source)
        self.assertNotIn("Authorization: Bearer", source)

    def test_ai_settings_are_versioned_and_chat_updates_use_a_separate_live_region(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        self.assertIn("function normalizeAIConfig(value)", source)
        self.assertIn("value.version === 1", source)
        self.assertIn("version: 1, ...aiConfig", source)
        self.assertIn("$('view').setAttribute('aria-live', 'off')", source)
        self.assertIn("announceStatus('Generating response.')", source)
        self.assertIn("Response complete.", source)
        self.assertIn("Response stopped.", source)

    def test_all_browser_entry_points_expose_ai_status_and_controls(self) -> None:
        for relative in ("index.html", "docs/index.html"):
            with self.subTest(page=relative):
                page = (ROOT / relative).read_text(encoding="utf-8")
                self.assertIn('id="connectionBadge"', page)
                self.assertIn('src=', page)
        docs_page = (ROOT / "docs/index.html").read_text(encoding="utf-8")
        self.assertIn('id="composerStatus"', docs_page)
        self.assertIn('id="cancelAI"', docs_page)
        home_page = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('id="demo-composer-status"', home_page)
        self.assertIn('id="demo-stop-btn"', home_page)

    def test_browser_guide_explains_local_ai_privacy_and_cors(self) -> None:
        guide = (ROOT / "docs/browser-demo.md").read_text(encoding="utf-8")
        self.assertIn("OLLAMA_ORIGINS", guide)
        self.assertIn("sent directly to the Ollama server", guide)
        self.assertIn("does not include a live web-search tool", guide)

    def test_clear_all_data_removes_saved_ai_settings(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        clear_action = source.split("else if (action === 'clearData')", 1)[1].split("else if (action === 'dark'", 1)[0]
        self.assertIn("localStorage.removeItem(aiStorageKey)", clear_action)
        self.assertIn("localStorage.removeItem(storageKey)", clear_action)
        self.assertIn("aiAbortController.abort()", clear_action)
        self.assertIn("aiModels = []", clear_action)

    def test_chat_history_limit_and_guided_sample_isolation(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        self.assertIn("const maxConversationMessages = 300;", source)
        self.assertIn("project.messages.length > maxConversationMessages", source)
        self.assertIn("project.messages.length + 2 > maxConversationMessages", source)
        self.assertIn("const sampleId = 'guided-research-journey';", source)
        self.assertIn("if (state.projects.length >= 20)", source)
        self.assertIn("state.projects.push(project);", source)

    def test_remote_ollama_http_is_rejected_and_https_is_confirmed(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        self.assertIn("parsed.protocol === 'http:' && !isLoopbackHost(parsed.hostname)", source)
        self.assertIn("const remoteServer = !isLoopbackHost(new URL(requestedUrl).hostname);", source)
        self.assertIn("Continue only if you control or trust it and it uses HTTPS.", source)

    def test_ollama_generation_has_an_explicit_token_cap(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        self.assertIn("const maxGeneratedTokens = 2048;", source)
        self.assertIn("num_predict: maxGeneratedTokens", source)

    def test_project_create_and_rename_only_report_success_after_save(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        project_form = source.split("  function projectForm(rename = false) {", 1)[1].split("  function exportProject() {", 1)[0]
        self.assertIn("if (!save()) {", project_form)
        self.assertIn("state.projects.pop(); state.active = previousActive;", project_form)
        self.assertIn("current().name = previousName;", project_form)

    def test_remote_ai_never_reconnects_without_fresh_consent(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        self.assertIn("if (aiConfig.enabled && savedRemote)", source)
        self.assertIn("if (remoteServer && (silent || !confirm(", source)
        self.assertIn("requires your explicit confirmation", source)
        self.assertIn("Live ${remoteServer ? 'remote' : 'local'} AI", source)

    def test_corrupt_saved_data_is_preserved_and_exportable(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        self.assertIn("let recoveryBackup = null;", source)
        self.assertIn("recoveryBackup = typeof saved === 'string' ? saved : null;", source)
        self.assertIn("let recoveryRequired = false;", source)
        self.assertIn("if (recoveryRequired && !replaceRecoveryBackup)", source)
        self.assertIn("const recoveryNotice = recoveryRequired", source)
        self.assertIn("download('prism-recovery-backup.json', recoveryBackup", source)
        self.assertIn("save(true)", source)

    def test_stream_parser_bounds_records_and_cancels_reader(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        self.assertIn("const maxStreamLineChars = 16384;", source)
        self.assertIn("const maxStreamBufferChars = 32768;", source)
        self.assertIn("buffer.length > maxStreamBufferChars", source)
        self.assertIn("await reader.cancel()", source)
        self.assertIn("reader.releaseLock()", source)

    def test_page_has_restrictive_csp_without_meta_frame_ancestors(self) -> None:
        for relative in ("index.html", "browser-demo.html", "docs/index.html"):
            with self.subTest(page=relative):
                page = (ROOT / relative).read_text(encoding="utf-8")
                self.assertIn("Content-Security-Policy", page)
                self.assertIn("style-src-attr 'none'", page)
                self.assertNotIn("'unsafe-inline'", page)
                self.assertNotIn("http://[::1]:11434", page)
                self.assertIn("object-src 'none'", page)
                self.assertIn("base-uri 'self'", page)
                self.assertNotIn("frame-ancestors", page)
                self.assertIn("strict-origin-when-cross-origin", page)
                self.assertNotIn(' style="', page)
        for relative in ("index.html", "docs/index.html"):
            with self.subTest(composer=relative):
                page = (ROOT / relative).read_text(encoding="utf-8")
                self.assertIn('maxlength="10000"', page)

    def test_ipv6_loopback_is_normalized_to_a_csp_allowed_origin(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        self.assertIn("parsed.hostname === '[::1]') parsed.hostname = 'localhost'", source)

    def test_external_new_tab_links_prevent_tabnabbing(self) -> None:
        for relative in ("index.html", "docs/index.html"):
            with self.subTest(page=relative):
                page = (ROOT / relative).read_text(encoding="utf-8")
                links = re.findall(r"<a\b[^>]*target=\"_blank\"[^>]*>", page)
                self.assertTrue(links)
                self.assertTrue(all('rel="noopener noreferrer"' in link for link in links))

    def test_inline_style_hashes_match_the_csp(self) -> None:
        for relative in ("docs/index.html",):
            with self.subTest(page=relative):
                page = (ROOT / relative).read_text(encoding="utf-8")
                policy = re.search(r"style-src ([^;]+)", page)
                self.assertIsNotNone(policy)
                allowed_hashes = set(re.findall(r"'sha256-[^']+'", policy.group(1)))
                styles = re.findall(r"<style>(.*?)</style>", page, re.DOTALL)
                self.assertTrue(styles)
                for style in styles:
                    digest = base64.b64encode(hashlib.sha256(style.encode("utf-8")).digest()).decode("ascii")
                    self.assertIn(f"'sha256-{digest}'", allowed_hashes)

    def test_model_discovery_rejects_redirects_and_oversized_responses(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        self.assertIn("const maxTagsResponseChars = 1048576;", source)
        self.assertIn("redirect: 'error'", source)
        self.assertIn("responseText.length > maxTagsResponseChars", source)
        self.assertIn("maxDiscoveredModels", source)

    def test_user_feedback_has_save_undo_retry_and_reduced_motion_support(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        styles = (ROOT / "demo.css").read_text(encoding="utf-8")
        self.assertIn("Saved in this browser", source)
        self.assertIn("label: 'Undo'", source)
        self.assertIn("button('Retry connection', 'retryAI'", source)
        self.assertIn("function retryLastResponse()", source)
        self.assertIn("chatSubmitting", source)
        self.assertIn("importBusy", source)
        self.assertIn("addEventListener('offline'", source)
        self.assertIn("@media (prefers-reduced-motion: reduce)", styles)
        self.assertIn("prism-thinking", styles)
        self.assertIn("loading-skeleton", source)
        self.assertIn("prism-skeleton", styles)

    def test_theme_switch_and_design_tokens_are_available(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        styles = (ROOT / "demo.css").read_text(encoding="utf-8")
        self.assertIn("function updateThemeToggle()", source)
        self.assertIn("action === 'toggleTheme'", source)
        self.assertIn("prefers-color-scheme: light", source)
        self.assertIn("--space-1: 4px", styles)
        self.assertIn("--space-2: 8px", styles)
        self.assertIn("--radius-lg:", styles)
        self.assertIn("--shadow-md:", styles)
        self.assertIn("--duration-normal:", styles)
        self.assertNotIn("--font-sans: Inter", styles)

    def test_landing_page_conversion_and_mobile_cta_are_available(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        styles = (ROOT / "demo.css").read_text(encoding="utf-8")
        landing = source.split("if (screen === 'Home') {", 1)[1].split("} else if (screen === 'Chat')", 1)[0]
        self.assertIn('class="public-nav${publicMenuOpen', source)
        self.assertIn("From scattered sources to a finished draft.", source)
        self.assertIn('id="demo"', source)
        self.assertIn('id="how"', source)
        self.assertIn('id="workflows"', source)
        self.assertIn('role="tablist"', source)
        self.assertIn('role="tabpanel"', source)
        self.assertIn("Try the live demo", landing)
        # The download is the primary call to action and states the published
        # version, size, and digest next to the button.
        hero = landing.split('class="landing-hero home-hero"', 1)[1].split("</section>", 1)[0]
        self.assertEqual(hero.count('class="download-link download-primary"'), 1, "the hero should carry one primary download button")
        self.assertLess(hero.index("Download for Windows") if "Download for Windows" in hero else 0, len(hero))
        self.assertGreaterEqual(landing.count('class="download-link download-primary"'), 3, "later sections should repeat the download call to action")
        self.assertIn(">Download for Windows</a>", landing)
        self.assertIn("esc(downloadUrl)", landing)
        self.assertIn("releases/download/v3.1.0/Prism-3.1.0.exe", source)
        self.assertIn("v${esc(release.version)}", landing)
        self.assertIn("bytes: 31324475", source, "the landing page should carry the real asset size")
        self.assertIn("sizeLabel", source, "the size label should be derived, not typed by hand")
        self.assertNotIn("'31.3 MB'", source, "the size must not be a hard-coded string")
        self.assertIn("36b261bf…5947c9", source)
        self.assertIn("Verify SHA-256", landing)
        self.assertIn("SHA256SUMS", source)
        self.assertIn("Unsigned installer, closed-source app.", landing)
        self.assertEqual(landing.count("<details><summary>"), 7)
        for guide in ("docs/research-workflow.md", "docs/browser-demo.md", "docs/latex-workflow.md", "docs/installation.md"):
            self.assertTrue((ROOT / guide).is_file(), f"Missing workflow proof guide: {guide}")
        self.assertIn("mobile-landing-cta", source)
        self.assertIn("mobile-cta-dock", source)
        self.assertIn("public-menu-toggle", source)
        self.assertIn(".public-home .sidebar", styles)
        self.assertIn(".public-home .top", styles)
        self.assertRegex(
            styles,
            r"body\.public-home\s*\{[^}]*display:\s*flex;[^}]*height:\s*100dvh;[^}]*overflow:\s*hidden;",
        )
        self.assertRegex(styles, r"\.public-home \.view\s*\{[^}]*overflow-y:\s*auto;")
        self.assertIn("Dismiss demo action", source)
        self.assertIn("min-height: 44px", styles)
        self.assertIn(".public-nav .theme-toggle", styles)
        self.assertIn("width: 44px", styles)
        self.assertIn("animation: none;", styles)
        self.assertIn("scroll-padding-top: 72px", styles)
        mobile_cta_styles = re.search(r"\.mobile-landing-cta\s*\{([^}]*)\}", styles)
        self.assertIsNotNone(mobile_cta_styles)
        self.assertNotIn("position: fixed;", mobile_cta_styles.group(1))
        self.assertEqual(styles.count("@media (prefers-reduced-motion: reduce)"), 1)

        for href in re.findall(r'<a\b[^>]*\bhref="([^"]+)"[^>]*>', landing, re.DOTALL):
            if "${" in href:
                continue  # resolved at runtime from the release facts
            if href.startswith("#"):
                anchor = href[1:]
                self.assertRegex(landing, rf'\bid="{re.escape(anchor)}"')
            elif not href.startswith(("https://", "http://", "mailto:")):
                self.assertTrue((ROOT / href).is_file(), f"Missing landing-page link target: {href}")

        for link in re.findall(r'<a\b[^>]*target="_blank"[^>]*>', landing, re.DOTALL):
            self.assertIn('rel="noopener noreferrer"', link)

    def test_security_page_matches_ollama_runtime_behavior(self) -> None:
        page = (ROOT / "security.html").read_text(encoding="utf-8")
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        self.assertIn("prism-browser-demo-v2", page)
        self.assertIn("prism-browser-ai-v1", page)
        self.assertIn("48,000 characters", page)
        self.assertIn("8,000 characters", page)
        self.assertIn("Remote HTTP is rejected", page)
        self.assertIn("fresh confirmation", page)
        self.assertIn("Remote HTTP is rejected", page)
        self.assertIn("HTTPS does not prove that a server is operated or controlled by someone you trust", page)
        self.assertIn("[::1]", page)
        self.assertIn("parsed.protocol === 'http:' && !isLoopbackHost(parsed.hostname)", source)
        self.assertIn("maxHistoryContextChars", source)

    def test_public_page_paths_and_placeholder_honesty_are_present(self) -> None:
        for relative in ("security.html", "404.html"):
            page = (ROOT / relative).read_text(encoding="utf-8")
            with self.subTest(page=relative):
                self.assertIn('rel="canonical"', page)
                self.assertIn('name="twitter:card"', page)
        not_found = (ROOT / "404.html").read_text(encoding="utf-8")
        landing = (ROOT / "demo.js").read_text(encoding="utf-8")
        self.assertNotIn("[REPLACE: real user testimonial]", landing)
        security_page = (ROOT / "security.html").read_text(encoding="utf-8")
        self.assertNotIn("[REPLACE:", security_page)
        self.assertIn("https://github.com/prismai-labs/Prism-Ai/security/advisories/new", security_page)
        for href in re.findall(r'<a\b[^>]*\bhref="([^"]+)"[^>]*>', not_found, re.DOTALL):
            if href.startswith("/Prism-Ai/"):
                target_rel = href[len("/Prism-Ai/"):].split("#", 1)[0]
                self.assertTrue((ROOT / target_rel).is_file(), href)
        self.assertIn('href="/Prism-Ai/demo.css"', not_found)
        self.assertTrue((ROOT / "demo.css").is_file())

        banner = ROOT / "prism-banner.jpg"
        self.assertTrue(banner.is_file())
        self.assertEqual(banner.read_bytes()[:3], b"\xff\xd8\xff")
        index = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('rel="canonical" href="https://prismai-labs.github.io/Prism-Ai/"', index)
        self.assertIn('property="og:url" content="https://prismai-labs.github.io/Prism-Ai/"', index)
        self.assertIn('name="description"', index)
        self.assertNotIn('href="browser-demo.html"', index)
        self.assertIn("noscript", index)
        browser_demo = (ROOT / "browser-demo.html").read_text(encoding="utf-8")
        self.assertIn('rel="canonical" href="https://prismai-labs.github.io/Prism-Ai/#demo"', browser_demo)
        self.assertIn('url=index.html#demo', browser_demo)
        self.assertIn('rel="icon" type="image/svg+xml" href="assets/images/prism-mark.svg"', index)
        self.assertIn('name="description"', (ROOT / "login.html").read_text(encoding="utf-8"))
        workspace = (ROOT / "workspace.html").read_text(encoding="utf-8")
        self.assertIn('id="workspace-main"', workspace)
        self.assertIn('role="main"', workspace)
        social = ROOT / "assets" / "images" / "prism-social.png"
        self.assertTrue(social.is_file(), "the social preview image should exist")
        self.assertEqual(social.read_bytes()[:8], b"\x89PNG\r\n\x1a\n", "the social preview should be a PNG")
        self.assertIn("Prism-Ai/assets/images/prism-social.png", index)
        self.assertIn('property="og:image:width" content="1200"', index)
        self.assertIn('property="og:image:height" content="630"', index)
        self.assertIn('property="og:image:alt"', index)
        self.assertNotIn("Prism-Ai/prism-banner.jpg", index)
        docs_index = (ROOT / "docs/index.html").read_text(encoding="utf-8")
        self.assertNotIn("DudeSquad999/Prism-Ai", docs_index)
        self.assertIn('rel="canonical" href="https://prismai-labs.github.io/Prism-Ai/docs/index.html"', docs_index)

        security = (ROOT / "security.html").read_text(encoding="utf-8")
        for href in re.findall(r'<a\b[^>]*\bhref="([^"]+)"[^>]*>', security, re.DOTALL):
            if not href.startswith(("https://", "http://", "mailto:", "#")):
                target_rel = href.split("#", 1)[0]
                self.assertTrue((ROOT / target_rel).is_file(), f"Missing security-page link target: {href}")
        for link in re.findall(r'<a\b[^>]*target="_blank"[^>]*>', security, re.DOTALL):
            self.assertIn('rel="noopener noreferrer"', link)

    def test_ai_code_blocks_are_escaped_and_copyable(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        self.assertIn("function renderMessageText(value)", source)
        self.assertIn("${esc(code)}</code>", source)
        self.assertIn('data-action="copyCode"', source)
        self.assertIn("Clipboard access failed.", source)

    def test_theme_text_colors_meet_wcag_aa(self) -> None:
        styles = (ROOT / "demo.css").read_text(encoding="utf-8")
        dark_block = re.search(r":root \{(.*?)\n\}", styles, re.DOTALL)
        light_block = re.search(r'\[data-theme="light"\] \{(.*?)\n\}', styles, re.DOTALL)
        self.assertIsNotNone(dark_block)
        self.assertIsNotNone(light_block)
        dark = dict(re.findall(r"--([\w-]+):\s*(#[0-9a-fA-F]{6})", dark_block.group(1)))
        light = dark.copy()
        light.update(dict(re.findall(r"--([\w-]+):\s*(#[0-9a-fA-F]{6})", light_block.group(1))))
        for theme, colors in (("dark", dark), ("light", light)):
            for foreground in ("text", "muted", "accent", "focus-ring"):
                for background in ("bg", "surface", "raised"):
                    with self.subTest(theme=theme, foreground=foreground, background=background):
                        self.assertGreaterEqual(
                            self._contrast(colors[foreground], colors[background]),
                            4.5
                        )
            for foreground in ("success", "warning", "danger"):
                with self.subTest(theme=theme, foreground=foreground):
                    self.assertGreaterEqual(self._contrast(colors[foreground], colors["surface"]), 4.5)
            self.assertGreaterEqual(self._contrast(colors["ink"], colors["accent"]), 4.5)
            self.assertGreaterEqual(self._contrast(colors["toast-check"], colors["text"]), 4.5)


if __name__ == "__main__":
    unittest.main()
