"""Contract checks for the static browser workspace's local AI integration."""

from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class BrowserAIContractTests(unittest.TestCase):
    def test_browser_client_uses_ollama_api_without_cloud_keys(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        self.assertIn("/api/tags", source)
        self.assertIn("/api/chat", source)
        self.assertIn("stream: true", source)
        self.assertIn("OLLAMA_ORIGINS", source)
        self.assertIn("aiStorageKey", source)
        self.assertNotIn("apiKey:", source)
        self.assertNotIn("Authorization: Bearer", source)

    def test_all_browser_entry_points_expose_ai_status_and_controls(self) -> None:
        for relative in ("index.html", "demo/index.html", "docs/index.html"):
            with self.subTest(page=relative):
                page = (ROOT / relative).read_text(encoding="utf-8")
                self.assertIn('id="connectionBadge"', page)
                self.assertIn('id="composerStatus"', page)
                self.assertIn('id="cancelAI"', page)
                self.assertIn('src=', page)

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

    def test_chat_history_limit_matches_project_import_limit(self) -> None:
        source = (ROOT / "demo.js").read_text(encoding="utf-8")
        self.assertIn("const maxConversationMessages = 300;", source)
        self.assertIn("project.messages.length > maxConversationMessages", source)
        self.assertIn("project.messages.length + 2 > maxConversationMessages", source)
        self.assertIn("current().messages.length + 2 > maxConversationMessages", source)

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
        page = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("Content-Security-Policy", page)
        self.assertIn("object-src 'none'", page)
        self.assertIn("base-uri 'self'", page)
        self.assertNotIn("frame-ancestors", page)
        self.assertIn("strict-origin-when-cross-origin", page)


if __name__ == "__main__":
    unittest.main()
