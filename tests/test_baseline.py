import copy
import hashlib
import tempfile
import unittest
from pathlib import Path
from tools.check_baseline import load, validate, verify_bytes

class BaselineTests(unittest.TestCase):
    def setUp(self):
        self.data = [load(p) for p in ("baseline/r2_manifest.json", "baseline/r2_coverage.json", "sources/registry.json", "sources/rights_review.json", "management/backlog.json")]

    def test_valid_reference(self):
        self.assertEqual(validate(*self.data)["release"], "BLOCKED")

    def test_bad_count(self):
        self.data[1]["knowledge"]["fields"]["cc"]["present"] += 1
        with self.assertRaises(ValueError):
            validate(*self.data)

    def test_duplicate_source(self):
        self.data[2]["sources"].append(copy.deepcopy(self.data[2]["sources"][0]))
        with self.assertRaises(ValueError):
            validate(*self.data)

    def test_missing_review(self):
        self.data[3]["pending_ids"].pop()
        with self.assertRaises(ValueError):
            validate(*self.data)

    def test_rights_hold(self):
        next(t for t in self.data[4]["items"] if t["id"] == "RC-002")["status"] = "done"
        with self.assertRaises(ValueError):
            validate(*self.data)

    def test_unapproved_copy(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / self.data[0]["files"][0]["path"]
            path.parent.mkdir(parents=True)
            path.write_bytes(b"test")
            with self.assertRaises(ValueError):
                validate(*self.data, root=Path(tmp))

    def test_hash_and_tamper(self):
        raw = b"abc"
        entry = {"bytes": 3, "sha256": hashlib.sha256(raw).hexdigest()}
        verify_bytes(raw, entry)
        with self.assertRaises(ValueError):
            verify_bytes(b"abd", entry)
        with self.assertRaises(ValueError):
            verify_bytes(b"ab", entry)

if __name__ == "__main__":
    unittest.main()
