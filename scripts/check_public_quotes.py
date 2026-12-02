#!/usr/bin/env python3
"""Validate optional public quotes without exposing their contents in output."""

from __future__ import annotations

import json
import re
import subprocess
import sys
from datetime import date
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
PUBLIC_QUOTES = ROOT / "testimonials.json"
PENDING_QUOTES = "testimonials.pending.json"


def _is_text(value: Any, maximum: int, *, allow_newlines: bool = False) -> bool:
    if not isinstance(value, str) or not value.strip() or len(value) > maximum:
        return False
    allowed = "\n\r\t" if allow_newlines else ""
    return all(ord(char) >= 32 or char in allowed for char in value)


def _is_date(value: Any) -> bool:
    if not isinstance(value, str):
        return False
    try:
        date.fromisoformat(value)
    except ValueError:
        return False
    return True


def validate_public_quotes(payload: Any) -> list[str]:
    errors: list[str] = []
    if not isinstance(payload, dict) or set(payload) != {"schemaVersion", "entries"}:
        return ["root must contain only schemaVersion and entries"]
    if payload["schemaVersion"] != 1:
        errors.append("schemaVersion must be 1")
    entries = payload["entries"]
    if not isinstance(entries, list) or len(entries) > 20:
        return errors + ["entries must be a list with no more than 20 records"]

    seen_ids: set[str] = set()
    required = {"id", "quote", "attribution", "consent", "approved", "approvedAt", "isMinor"}
    allowed = required | {"context", "guardianConsent"}
    for index, entry in enumerate(entries, start=1):
        prefix = f"entry {index}"
        if not isinstance(entry, dict) or not required.issubset(entry) or not set(entry).issubset(allowed):
            errors.append(f"{prefix} has an invalid shape")
            continue
        if not isinstance(entry["id"], str) or not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,63}", entry["id"]):
            errors.append(f"{prefix} has an invalid id")
        elif entry["id"] in seen_ids:
            errors.append(f"{prefix} has a duplicate id")
        else:
            seen_ids.add(entry["id"])
        if not _is_text(entry["quote"], 600, allow_newlines=True):
            errors.append(f"{prefix} has an invalid quote field")
        if not _is_text(entry["attribution"], 100):
            errors.append(f"{prefix} has an invalid attribution field")
        if "context" in entry and (not isinstance(entry["context"], str) or len(entry["context"]) > 120):
            errors.append(f"{prefix} has an invalid context field")
        consent = entry["consent"]
        if (not isinstance(consent, dict) or set(consent) != {"granted", "grantedAt", "scope"} or
                consent["granted"] is not True or consent["scope"] != "website" or not _is_date(consent["grantedAt"])):
            errors.append(f"{prefix} has no valid publication consent record")
        if entry["approved"] is not True or not _is_date(entry["approvedAt"]):
            errors.append(f"{prefix} is not approved with a valid approval date")
        if not isinstance(entry["isMinor"], bool):
            errors.append(f"{prefix} must declare whether the author is a minor")
        elif entry["isMinor"] and entry.get("guardianConsent") is not True:
            errors.append(f"{prefix} requires guardian consent")
        elif "guardianConsent" in entry and not isinstance(entry["guardianConsent"], bool):
            errors.append(f"{prefix} has an invalid guardian consent value")
    return errors


def main() -> int:
    errors: list[str] = []
    ignore_file = ROOT / ".gitignore"
    ignored = {line.strip() for line in ignore_file.read_text(encoding="utf-8").splitlines()}
    if PENDING_QUOTES not in ignored:
        errors.append(f"{PENDING_QUOTES} must remain ignored")
    tracked = subprocess.run(
        ["git", "ls-files", "--error-unmatch", PENDING_QUOTES],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )
    if tracked.returncode == 0:
        errors.append(f"{PENDING_QUOTES} must not be tracked")
    elif tracked.returncode != 1:
        errors.append("could not check whether the pending quotes file is tracked")

    if PUBLIC_QUOTES.exists():
        try:
            errors.extend(validate_public_quotes(json.loads(PUBLIC_QUOTES.read_text(encoding="utf-8"))))
        except (OSError, UnicodeError, json.JSONDecodeError):
            errors.append("testimonials.json is not readable valid JSON")
    if errors:
        print("Public quote checks failed:")
        for error in errors:
            print(f"- {error}")
        return 1
    print("Public quote checks passed; no quote text was printed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
