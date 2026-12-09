"""Regression tests for keeping demo sign-in from persisting typed identity data."""

from __future__ import annotations

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class ProviderSignInPrivacyTests(unittest.TestCase):
    def test_provider_modal_only_offers_sample_profiles(self) -> None:
        page = (ROOT / "login.html").read_text(encoding="utf-8")
        script = (ROOT / "js" / "login.js").read_text(encoding="utf-8")
        self.assertNotIn("oauth-custom", page)
        self.assertNotIn("oauth-custom", script)
        self.assertNotIn("or enter another account", page)
        self.assertIn("does not collect custom account details", page)

    def test_provider_sign_in_ignores_caller_supplied_identity(self) -> None:
        script = (ROOT / "js" / "auth-service.js").read_text(encoding="utf-8")
        self.assertIn("profile.id === account.id", script)
        self.assertNotIn("account.name", script)
        self.assertNotIn("account.email", script)
        self.assertNotIn("account.role", script)
        self.assertNotIn("account.plan", script)
        self.assertIn("Choose one of the sample profiles", script)


if __name__ == "__main__":
    unittest.main()
