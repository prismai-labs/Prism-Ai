#!/usr/bin/env python3
"""Generate a SHA256SUMS file for release assets.

Usage:
    python scripts/make_sha256sums.py Prism-3.2.0-Setup.exe > SHA256SUMS

The output uses the standard GNU coreutils format ("<digest>  <name>"), so it
works with `sha256sum -c SHA256SUMS` on Linux and `Get-FileHash` comparisons on
Windows. Upload the resulting file as a release asset next to the installer.
"""

from __future__ import annotations

import hashlib
import sys
from pathlib import Path


def digest(path: Path) -> str:
    sha = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            sha.update(chunk)
    return sha.hexdigest()


def render(paths: list[Path]) -> str:
    if not paths:
        raise SystemExit("Give at least one file to hash.")
    lines = []
    for path in sorted(paths, key=lambda item: item.name):
        if not path.is_file():
            raise SystemExit(f"Not a file: {path}")
        lines.append(f"{digest(path)}  {path.name}")
    return "\n".join(lines) + "\n"


def main(argv: list[str]) -> int:
    sys.stdout.write(render([Path(arg) for arg in argv]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
