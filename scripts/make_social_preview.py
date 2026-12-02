#!/usr/bin/env python3
"""Regenerate assets/images/prism-social.png from the canonical brand mark.

The social preview is built from assets/images/prism-mark.svg itself, so the
favicon and the Open Graph image cannot drift apart. The only requirement is a
local Playwright install:

    NODE_PATH=/path/to/node_modules python3 scripts/make_social_preview.py

If Playwright lives somewhere NODE_PATH does not cover, point at the entry file
with PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs.

Nothing is fetched from a third-party host; the page below loads one local file.
"""
from __future__ import annotations

import pathlib
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
MARK = ROOT / "assets" / "images" / "prism-mark.svg"
OUT = ROOT / "assets" / "images" / "prism-social.png"

PAGE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><style>
  * {{ margin: 0; padding: 0; box-sizing: border-box; }}
  body {{ width: 1200px; height: 630px; background: #0c0e13; color: #f4f6fb;
          font-family: "Segoe UI", system-ui, sans-serif; padding: 37px 84px 0; }}
  .row {{ display: flex; align-items: center; gap: 28px; }}
  .word {{ font-size: 78px; font-weight: 800; letter-spacing: -0.02em; }}
  h1 {{ margin-top: 44px; font-size: 62px; line-height: 1.1; letter-spacing: -0.02em; max-width: 15ch; }}
  p {{ margin-top: 26px; font-size: 30px; color: #c0c8d6; max-width: 32ch; line-height: 1.35; }}
  .rule {{ margin-top: 34px; height: 4px; width: 120px; border-radius: 2px;
           background: linear-gradient(90deg, #a48cff, #ff7a93, #ffc35c, #4fd1a1); }}
</style></head><body>
  <div class="row">
    <img src="{mark}" alt="Prism logo" width="150" height="125">
    <div class="word">Prism AI</div>
  </div>
  <h1>From scattered sources to a finished draft.</h1>
  <p>Research and academic writing for Windows. Local Ollama or your own API key.</p>
  <div class="rule"></div>
</body></html>
"""

SCRIPT = """
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto(process.argv[2], { waitUntil: 'networkidle' });
  await page.screenshot({ path: process.argv[3] });
  await browser.close();
})();
"""


def main() -> int:
    if not MARK.exists():
        print(f"Missing brand mark: {MARK}", file=sys.stderr)
        return 1
    with tempfile.TemporaryDirectory() as scratch:
        html = pathlib.Path(scratch) / "social-preview.html"
        html.write_text(PAGE.format(mark=MARK.as_uri()), encoding="utf-8")
        script = pathlib.Path(scratch) / "social-preview.cjs"
        script.write_text(SCRIPT, encoding="utf-8")
        result = subprocess.run(
            ["node", str(script), html.as_uri(), str(OUT)],
            cwd=ROOT,
            check=False,
        )
    return result.returncode


if __name__ == "__main__":
    raise SystemExit(main())
