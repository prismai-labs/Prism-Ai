"""Cheap guards for the Phase 5 design system.

These tests do not try to judge taste. They check the two things that broke
before Phase 5 and would break again silently:

1. Every page-level block is laid out with the shared container, so there is
   one left edge and one gutter instead of a different max-width per section.
2. The stylesheet uses the declared spacing and radius scale, and the small
   set of surfaces, rather than one-off numbers.
"""

from __future__ import annotations

import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSS = (ROOT / "demo.css").read_text(encoding="utf-8")
TOUR_CSS = (ROOT / "demo-tour.css").read_text(encoding="utf-8")
DEMO_JS = (ROOT / "demo.js").read_text(encoding="utf-8")

PHASE5_MARKER = "Phase 5: one design system"
ALLOWED_SPACING = {4, 8, 12, 16, 24, 32, 48, 64}
ALLOWED_RADII = {"8px", "14px", "0", "50%", "inherit"}


def phase5_block() -> str:
    index = CSS.find(PHASE5_MARKER)
    if index == -1:
        return ""
    return CSS[index:]


class SpacingScaleTest(unittest.TestCase):
    def test_scale_is_the_documented_eight_steps(self):
        block = phase5_block()
        steps = re.findall(r"--s([1-8]):\s*(\d+)px;", block)
        self.assertEqual(
            [(int(k), int(v)) for k, v in steps],
            [(1, 4), (2, 8), (3, 12), (4, 16), (5, 24), (6, 32), (7, 48), (8, 64)],
        )
        for _, value in steps:
            self.assertIn(int(value), ALLOWED_SPACING)

    def test_phase5_uses_no_unscaled_padding_or_gap_literals(self):
        block = phase5_block()
        offenders = []
        for prop in ("padding", "padding-top", "padding-right", "padding-bottom",
                     "padding-left", "padding-inline", "padding-block", "gap",
                     "row-gap", "column-gap", "margin-top", "margin-bottom"):
            pattern = re.compile(rf"^\s*{prop}:\s*([^;]+);", re.MULTILINE)
            for value in pattern.findall(block):
                if "var(--" in value or "clamp(" in value or value.strip() in ("0", "0 auto", "auto"):
                    continue
                for number in re.findall(r"(\d+(?:\.\d+)?)px", value):
                    if float(number) not in ALLOWED_SPACING and float(number) != 0:
                        offenders.append(f"{prop}: {value.strip()}")
        self.assertEqual(offenders, [], f"off-scale spacing in Phase 5 block: {offenders}")


class RadiusTest(unittest.TestCase):
    def test_only_two_radii_are_declared(self):
        block = phase5_block()
        self.assertIn("--r-sm: 8px;", block)
        self.assertIn("--r-md: 14px;", block)
        declared = re.findall(r"--(r-[a-z0-9-]+):\s*([^;]+);", block)
        self.assertEqual(
            sorted(declared),
            [("r-md", "14px"), ("r-sm", "8px")],
            "the Phase 5 layer must declare exactly two radii",
        )

    def test_stylesheet_has_no_off_scale_radius_literals(self):
        text = CSS + "\n" + TOUR_CSS
        offenders = []
        for value in re.findall(r"border-radius:\s*([^;]+);", text):
            value = value.strip()
            if "var(--" in value:
                continue
            for part in value.split():
                if part in ALLOWED_RADII:
                    continue
                offenders.append(value)
                break
        self.assertEqual(offenders, [], f"off-scale radii: {sorted(set(offenders))}")

    def test_shadows_are_reserved_for_overlays(self):
        block = phase5_block()
        shadows = [s.strip() for s in re.findall(r"box-shadow:\s*([^;]+);", block)]
        for value in shadows:
            if value == "none" or "var(--shadow-overlay)" in value:
                continue
            self.fail(f"unexpected shadow in the Phase 5 layer: {value}")
        layered = [s for s in re.findall(r"box-shadow:\s*([^;]+);", CSS)
                   if s.count(",") > 0 and "var(--" not in s]
        # Every remaining stacked shadow must belong to an overlay, not a card.
        for value in layered:
            self.assertNotIn("0 4px 18px", value)


class ContainerTest(unittest.TestCase):
    def test_every_page_level_block_uses_the_shared_container(self):
        page_blocks = [
            (ROOT / "404.html").read_text(encoding="utf-8"),
            (ROOT / "security.html").read_text(encoding="utf-8"),
            (ROOT / "docs" / "index.html").read_text(encoding="utf-8"),
        ]
        for text in page_blocks:
            for match in re.findall(r"<[a-z]+[^>]*class=\"([^\"]*)\"", text):
                classes = match.split()
                if "page" in classes:
                    self.assertIn(
                        "container", classes,
                        f'page block without the shared container: class="{match}"',
                    )

    def test_rendered_views_wrap_their_blocks_in_the_container(self):
        self.assertIn('class="page container"', DEMO_JS)
        # The landing is the largest renderer: every section it emits sits
        # inside the one page container.
        bare = len(re.findall(r'class="page"', DEMO_JS))
        self.assertEqual(bare, 0, "a rendered page block is missing the container class")

    def test_one_container_width_and_one_gutter(self):
        block = phase5_block()
        self.assertEqual(len(re.findall(r"--container:", block)), 1)
        self.assertEqual(len(re.findall(r"--gutter:", block)), 1)
        self.assertIn("--container: 1120px;", block)
        self.assertIn("--gutter: clamp(16px, 4vw, 32px);", block)


class SurfaceTest(unittest.TestCase):
    def test_only_one_raised_surface_token(self):
        block = phase5_block()
        self.assertIn("--raised-surface: var(--surface);", block)
        aliases = re.findall(r"--raised(?:-[a-z0-9]+)?:\s*([^;]+);", block)
        self.assertEqual(
            set(a.strip() for a in aliases),
            {"var(--surface)"},
            "secondary surface tokens must resolve to the single raised surface",
        )


if __name__ == "__main__":
    unittest.main()
