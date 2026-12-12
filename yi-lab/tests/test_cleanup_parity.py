"""Redundancy cleanup must not change persisted identities or input guards."""
import hashlib
import json
import unittest
from unittest.mock import patch

from yilab import build_optimizer, client_evidence, client_review, combat, historical_r2, mechanics, scenario
from yilab.serialization import canonical, digest


class CleanupParityTests(unittest.TestCase):
    def test_hash_contracts(self):
        row = {"z": "Yi – Việt", "a": {"b": [1, True, None], "a": 2}}
        for ascii_mode in (False, True):
            old = json.dumps(row, sort_keys=True, separators=(",", ":"),
                             allow_nan=False, ensure_ascii=ascii_mode)
            self.assertEqual(canonical(row, ensure_ascii=ascii_mode), old)
            expected = hashlib.sha256(old.encode()).hexdigest()
            self.assertEqual(digest(row, ensure_ascii=ascii_mode), expected)
            self.assertEqual(client_review.digest(row) if ascii_mode else build_optimizer.digest(row), expected)
        self.assertIs(scenario.canonical, canonical)
        self.assertIs(build_optimizer.canonical, canonical)
        for value in (float("nan"), float("inf"), -float("inf")):
            with self.assertRaises(ValueError):
                digest(value)

    def test_shared_group_key_preserves_review_identity(self):
        row = {"measurement": "B01.stats", "setup": "Yi", "client_build": "7.3g",
               "conditions": {"z": "Việt", "a": 1}}
        old = ("B01.stats", "Yi", "7.3g", json.dumps(row["conditions"], sort_keys=True,
               separators=(",", ":"), allow_nan=False))
        self.assertIs(client_review.group_key, client_evidence.group_key)
        self.assertEqual(client_review.group_key(row), old)
        self.assertEqual(client_evidence.group_key({**row, "conditions": {"a": 1, "z": "Việt"}}), old)

    def test_numeric_validation_contract(self):
        self.assertIs(combat.finite, mechanics.finite)
        for value in (True, False, None, "1", float("nan"), float("inf"), -float("inf")):
            for validator in (mechanics.finite, mechanics.nonnegative):
                with self.assertRaisesRegex(ValueError, "^test$"):
                    validator(value, "test")
        self.assertEqual(combat.finite(-1, "test"), -1)
        with self.assertRaisesRegex(ValueError, "^test$"):
            mechanics.nonnegative(-1, "test")
        for value in (0, 1, 1.5):
            self.assertIs(mechanics.nonnegative(value, "test"), value)

    def test_metadata_delegates_to_inventory(self):
        expected = {"slots": []}
        with patch("yilab.historical_r2.load_inventory", return_value=({}, expected)) as load:
            self.assertIs(historical_r2.load_metadata(), expected)
            load.assert_called_once_with()


if __name__ == "__main__":
    unittest.main()
