"""Tests for the credential patterns used by the Git history scan.

Every fake credential in this file is assembled at run time from short
fragments, so no key-shaped literal is ever stored in the repository or
matched by GitHub push protection. The fragments are inert on their own.
"""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

from check_git_history_secrets import find_categories


def anthropic_key(body_length: int = 95) -> str:
    """A key shaped like sk-ant-api03-... with a filler body of the given length."""

    prefix = "-".join(["sk", "ant", "api03"]) + "-"
    chunk = "fake" + "Key" + "-" + "0000" + "_"
    filler = chunk * (body_length // len(chunk) + 2)
    return prefix + filler[:body_length]


def openai_project_key(body_length: int = 140) -> str:
    """A key shaped like sk-proj-... with hyphens and underscores in the body."""

    prefix = "-".join(["sk", "proj"]) + "-"
    chunk = "NotA" + "Real" + "_" + "Key" + "-"
    filler = chunk * (body_length // len(chunk) + 2)
    return prefix + filler[:body_length]


class AnthropicKeyTests(unittest.TestCase):
    def test_flags_a_realistic_anthropic_key(self) -> None:
        self.assertIn("anthropic_key", find_categories(anthropic_key()))
        self.assertEqual(len(anthropic_key()), len("sk-ant-api03-") + 95)

    def test_flags_an_anthropic_key_inside_an_assignment(self) -> None:
        line = f'ANTHROPIC_API_KEY = "{anthropic_key(40)}"'
        self.assertIn("anthropic_key", find_categories(line))

    def test_flags_a_key_with_hyphens_and_underscores_in_the_body(self) -> None:
        body = ("Ab1_-" * 12)
        self.assertIn("anthropic_key", find_categories(f"sk-ant-api03-{body}"))

    def test_ignores_the_bare_prefix(self) -> None:
        self.assertEqual(find_categories("sk-ant-"), [])

    def test_ignores_a_truncated_key(self) -> None:
        self.assertEqual(find_categories("sk-ant-api03-abc123"), [])

    def test_ignores_a_placeholder_in_angle_brackets(self) -> None:
        self.assertEqual(find_categories("ANTHROPIC_API_KEY=sk-ant-api03-<your-key-here>"), [])

    def test_ignores_prose_about_the_key_format(self) -> None:
        self.assertEqual(find_categories("Anthropic keys start with sk-ant-api03- followed by the key body."), [])

    def test_ignores_a_word_that_merely_ends_in_the_prefix(self) -> None:
        self.assertEqual(find_categories("task-ant-api03-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"), [])


class OpenAIProjectKeyTests(unittest.TestCase):
    def test_flags_a_realistic_project_key(self) -> None:
        self.assertIn("openai_project_key", find_categories(openai_project_key()))

    def test_flags_a_project_key_inside_a_json_value(self) -> None:
        line = '{"OPENAI_API_KEY": "' + openai_project_key(60) + '"}'
        self.assertIn("openai_project_key", find_categories(line))

    def test_ignores_the_bare_prefix(self) -> None:
        self.assertEqual(find_categories("sk-proj-"), [])

    def test_ignores_a_truncated_key(self) -> None:
        self.assertEqual(find_categories("sk-proj-Ab1"), [])

    def test_ignores_a_placeholder_example(self) -> None:
        self.assertEqual(find_categories("OPENAI_API_KEY = 'sk-proj-YOUR_KEY'"), [])

    def test_ignores_a_reference_in_a_url_path(self) -> None:
        self.assertEqual(find_categories("https://example.test/docs/sk-proj-"), [])

    def test_ignores_an_unrelated_identifier(self) -> None:
        self.assertEqual(find_categories("sk-project-alpha-aaaaaaaaaaaaaaaaaaaaaaaa"), [])


class LegacyKeyTests(unittest.TestCase):
    def test_still_flags_the_plain_openai_key_shape(self) -> None:
        self.assertIn("openai_style_key", find_categories("sk-" + "a" * 48))

    def test_negative_control_is_clean(self) -> None:
        self.assertEqual(find_categories("The quick brown fox jumps over the lazy dog."), [])


if __name__ == "__main__":
    unittest.main()
