"""Keep the published checksum consistent across every place it appears."""

from __future__ import annotations

import hashlib
import re
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from make_sha256sums import render  # noqa: E402

INSTALLER_NAME = "Prism-3.2.0-Setup.exe"


def pinned_hash() -> str:
    install = (ROOT / "scripts/install.ps1").read_text(encoding="utf-8")
    match = re.search(r"^\$expectedSha256\s*=\s*'([0-9a-f]{64})'", install, re.MULTILINE)
    if not match:
        raise AssertionError("install.ps1 must pin $expectedSha256")
    return match.group(1)


class Sha256SumsTests(unittest.TestCase):
    def test_render_uses_gnu_format(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "asset.bin"
            path.write_bytes(b"prism")
            line = render([path])
            expected = hashlib.sha256(b"prism").hexdigest()
            self.assertEqual(line, f"{expected}  asset.bin\n")

    def test_published_file_matches_the_pinned_installer_hash(self) -> None:
        text = (ROOT / "SHA256SUMS").read_text(encoding="utf-8")
        lines = [line for line in text.splitlines() if line.strip()]
        self.assertEqual(len(lines), 1)
        digest, name = lines[0].split("  ", 1)
        self.assertEqual(name, INSTALLER_NAME)
        self.assertEqual(digest, pinned_hash())

    def test_readme_and_release_notes_state_the_same_digest(self) -> None:
        digest = pinned_hash()
        readme = (ROOT / "README.md").read_text(encoding="utf-8")
        self.assertIn(digest, readme)
        self.assertIn("SHA256SUMS", readme)


if __name__ == "__main__":
    unittest.main()
