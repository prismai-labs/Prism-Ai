"""Regression tests for the Prism website audit remediation."""

from __future__ import annotations

import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = json.loads((ROOT / "release-manifest.json").read_text(encoding="utf-8"))
INSTALLER = f"https://github.com/prismai-labs/Prism-Ai/releases/download/{MANIFEST['tag']}/{MANIFEST['asset']}"


class DownloadAndBrandConsistencyTests(unittest.TestCase):
    def test_homepage_download_is_a_direct_installer_link(self) -> None:
        home = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn(INSTALLER, home)
        self.assertIn("Release notes &amp; all versions", home)
        self.assertIn(MANIFEST["sha256"], home)
        self.assertIn("Checksum matches the published digest.", home)

    def test_browser_workspace_download_is_direct(self) -> None:
        home = (ROOT / "index.html").read_text(encoding="utf-8")
        demo_redirect = (ROOT / "browser-demo.html").read_text(encoding="utf-8")
        self.assertIn(INSTALLER, home)
        self.assertNotIn('href="https://github.com/prismai-labs/Prism-Ai/releases/latest"', home)
        self.assertIn('url=index.html#demo', demo_redirect)

    def test_installer_helper_is_pinned_and_does_not_execute_on_inspection(self) -> None:
        home = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertRegex(home, r"raw\.githubusercontent\.com/prismai-labs/Prism-Ai/[0-9a-f]{40}/scripts/install\.ps1")
        self.assertIn("Get-Content -LiteralPath $script", home)
        self.assertIn("Review the script before choosing to run it", home)
        self.assertNotIn("Get-Content -LiteralPath $script</pre>\n&amp; $script", home)

    def test_workspace_and_login_use_the_canonical_prism_mark(self) -> None:
        for page in ("workspace.html", "login.html"):
            text = (ROOT / page).read_text(encoding="utf-8")
            self.assertIn('class="site-brand-mark" src="assets/images/prism-mark.svg"', text)


class WorkspaceActionSafetyTests(unittest.TestCase):
    def test_studio_proposal_requires_explicit_review_and_acceptance(self) -> None:
        page = (ROOT / "workspace.html").read_text(encoding="utf-8")
        script = (ROOT / "js" / "workspace.js").read_text(encoding="utf-8")
        self.assertIn('id="studio-proposal-modal"', page)
        self.assertIn('id="studio-proposal-preview"', page)
        self.assertIn('id="apply-studio-proposal"', page)
        self.assertIn('id="discard-studio-proposal"', page)
        self.assertIn("openStudioProposal(res && res.snippet, instruction)", script)
        self.assertIn("state.pendingStudioProposal", script)
        self.assertIn("Proposed LaTeX edit applied to your document.", script)

    def test_studio_preview_does_not_claim_to_compile_with_tectonic(self) -> None:
        page = (ROOT / "workspace.html").read_text(encoding="utf-8")
        script = (ROOT / "js" / "workspace.js").read_text(encoding="utf-8")
        self.assertIn("Print / Save PDF", page)
        self.assertIn("does not compile with Tectonic", page)
        self.assertIn("Tectonic compilation is a Windows-app feature.", script)

    def test_workspace_actions_have_confirmation_and_feedback(self) -> None:
        script = (ROOT / "js" / "workspace.js").read_text(encoding="utf-8")
        self.assertIn("Append this response to the end of the current Prism Studio document?", script)
        self.assertIn("Delete this conversation from this browser?", script)
        self.assertIn("Added the Prism Chat response to project notes.", script)
        self.assertIn("BibTeX reference removed.", script)

    def test_workspace_tabs_and_notes_expose_state_to_assistive_technology(self) -> None:
        page = (ROOT / "workspace.html").read_text(encoding="utf-8")
        script = (ROOT / "js" / "workspace.js").read_text(encoding="utf-8")
        self.assertIn('aria-controls="notes-drawer" aria-expanded="true"', page)
        self.assertIn('role="tab" aria-selected="true" data-studio-tab="editor"', page)
        self.assertIn('aria-pressed="true"', page)
        self.assertIn('setAttribute("aria-selected", String(selected))', script)
        self.assertIn('setAttribute("aria-expanded", String(state.notesOpen))', script)

    def test_notes_and_code_panels_have_small_viewport_fallbacks(self) -> None:
        css = (ROOT / "css" / "styles.css").read_text(encoding="utf-8")
        self.assertIn(".workspace-page .notes-drawer", css)
        self.assertIn("max-height: calc(100dvh - 56px - env(safe-area-inset-bottom))", css)
        self.assertIn(".workspace-page .message-body .code-block-wrap pre", css)
        self.assertIn("overflow-wrap: anywhere", css)

    def test_workspace_feedback_is_live_announced(self) -> None:
        page = (ROOT / "workspace.html").read_text(encoding="utf-8")
        script = (ROOT / "js" / "workspace.js").read_text(encoding="utf-8")
        self.assertIn('id="workspace-feedback" class="workspace-feedback" role="status" aria-live="polite"', page)
        self.assertIn("function showWorkspaceFeedback(message)", script)


if __name__ == "__main__":
    unittest.main()
