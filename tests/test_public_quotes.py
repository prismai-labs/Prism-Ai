import unittest

from scripts.check_public_quotes import validate_public_quotes


class PublicQuoteSchemaTests(unittest.TestCase):
    def test_empty_collection_is_valid_without_public_quotes(self) -> None:
        self.assertEqual(validate_public_quotes({"schemaVersion": 1, "entries": []}), [])

    def test_invalid_records_are_rejected_without_echoing_content(self) -> None:
        errors = validate_public_quotes(
            {
                "schemaVersion": 1,
                "entries": [
                    {
                        "id": "sample",
                        "quote": "",
                        "attribution": "",
                        "consent": {"granted": False, "grantedAt": "", "scope": "website"},
                        "approved": False,
                        "approvedAt": "",
                        "isMinor": True,
                        "guardianConsent": False,
                    }
                ],
            }
        )
        self.assertTrue(any("quote field" in error for error in errors))
        self.assertTrue(any("publication consent" in error for error in errors))
        self.assertTrue(any("not approved" in error for error in errors))
        self.assertTrue(any("guardian consent" in error for error in errors))
        self.assertFalse(any("testimonials" in error.lower() for error in errors))

    def test_unknown_root_fields_and_schema_versions_are_rejected(self) -> None:
        self.assertTrue(validate_public_quotes({"schemaVersion": 2, "entries": [], "owner": ""}))
        self.assertIn("schemaVersion must be 1", validate_public_quotes({"schemaVersion": 2, "entries": []}))


if __name__ == "__main__":
    unittest.main()
