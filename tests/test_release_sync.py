"""Cross-file checks for the published release facts.

`release-manifest.json` is the single record of what v3.2.0 actually is: the
version, the asset name, the byte count and the SHA-256 digest. Every page,
script and document that repeats one of those facts is checked against it, so
a bump that touches only some of them fails here instead of shipping.
"""

import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = json.loads((ROOT / "release-manifest.json").read_text(encoding="utf-8"))

README = ROOT / "README.md"
SUMS = ROOT / "SHA256SUMS"
INSTALL = ROOT / "scripts" / "install.ps1"
INSTALL_DOC = ROOT / "docs" / "installation.md"
CHANGELOG = ROOT / "CHANGELOG.md"
DEMO = ROOT / "demo.js"


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def size_label(byte_count: int) -> str:
    """The landing page labels megabytes in decimal units, to one decimal place."""

    return f"{byte_count / 1_000_000:.1f} MB"


def demo_release_block() -> str:
    source = read(DEMO)
    match = re.search(r"const release = \{(.*?)\n  \};", source, re.S)
    assert match, "demo.js should declare a release object"
    return match.group(1)


class ManifestTests(unittest.TestCase):
    def test_manifest_holds_the_published_asset(self) -> None:
        self.assertTrue(MANIFEST["tag"].startswith(f"v{MANIFEST['version']}"))
        self.assertIn(MANIFEST["version"], MANIFEST["asset"])
        self.assertTrue(MANIFEST["asset"].endswith(".exe"))
        self.assertRegex(MANIFEST["sha256"], r"^[0-9a-f]{64}$")
        self.assertGreater(MANIFEST["bytes"], 0)

    def test_size_label_rounds_the_real_byte_count(self) -> None:
        self.assertEqual(size_label(MANIFEST["bytes"]), f"{MANIFEST['bytes'] / 1_000_000:.1f} MB")
        self.assertEqual(size_label(1_005_000), "1.0 MB")
        self.assertEqual(size_label(1_050_000), "1.1 MB")

    def test_size_label_is_derived_from_the_byte_count(self) -> None:
        block = demo_release_block()
        self.assertEqual(
            int(re.search(r"bytes:\s*(\d+)", block).group(1)),
            MANIFEST["bytes"],
            "the landing page byte count must equal the manifest",
        )
        source = read(DEMO)
        self.assertIn("(release.bytes / 1000000).toFixed(1)", source, "the size label must be computed")
        self.assertNotIn(f"'{size_label(MANIFEST['bytes'])}'", source, "the size label must not be typed by hand")


class VersionTests(unittest.TestCase):
    def test_readme(self) -> None:
        self.assertIn(
            f"latest published Windows release documented in this README is **v{MANIFEST['version']}**",
            read(README),
        )

    def test_sha256sums(self) -> None:
        self.assertIn(MANIFEST["asset"], read(SUMS), "SHA256SUMS should name the current asset")

    def test_install_script(self) -> None:
        script = read(INSTALL)
        self.assertIn(f"$version = '{MANIFEST['version']}'", script)
        self.assertIn(f"/download/{MANIFEST['tag']}/{MANIFEST['asset']}", script)

    def test_installation_doc(self) -> None:
        self.assertIn(f"v{MANIFEST['version']}", read(INSTALL_DOC))

    def test_changelog(self) -> None:
        self.assertIn(f"## [{MANIFEST['version']}]", read(CHANGELOG))

    def test_landing_page(self) -> None:
        self.assertIn(f"version: '{MANIFEST['version']}'", demo_release_block())


class DigestTests(unittest.TestCase):
    def test_sha256sums_line(self) -> None:
        line = read(SUMS).strip().splitlines()
        self.assertEqual(len(line), 1, "SHA256SUMS should hold exactly one line")
        digest, asset = line[0].split()
        self.assertEqual(digest, MANIFEST["sha256"])
        self.assertEqual(asset, MANIFEST["asset"])

    def test_install_script_expected_digest(self) -> None:
        self.assertIn(f"$expectedSha256 = '{MANIFEST['sha256']}'", read(INSTALL))

    def test_readme_expected_digest(self) -> None:
        self.assertIn(f"`{MANIFEST['sha256']}`", read(README))

    def test_landing_page_short_digest(self) -> None:
        short = f"{MANIFEST['sha256'][:8]}…{MANIFEST['sha256'][-6:]}"
        self.assertIn(f"sha256Short: '{short}'", demo_release_block())


class InstallerUrlTests(unittest.TestCase):
    def test_landing_page_links_the_manifest_asset(self) -> None:
        self.assertIn(
            f"releases/download/{MANIFEST['tag']}/{MANIFEST['asset']}",
            demo_release_block(),
        )

    def test_homepage_and_browser_demo_link_the_manifest_asset(self) -> None:
        url = (
            "https://github.com/prismai-labs/Prism-Ai/releases/download/"
            f"{MANIFEST['tag']}/{MANIFEST['asset']}"
        )
        for page in ("index.html", "browser-demo.html"):
            with self.subTest(page=page):
                self.assertIn(url, read(ROOT / page), f"{page} must download the current manifest asset")

    def test_landing_size_label_reaches_the_page(self) -> None:
        source = read(DEMO)
        self.assertIn("${esc(sizeLabel)}", source, "the hero should render the derived size label")


if __name__ == "__main__":
    unittest.main()
