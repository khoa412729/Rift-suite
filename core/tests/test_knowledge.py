import copy
import json
import unittest
from datetime import date, timedelta
from tools.check_knowledge import ROOT, validate, compare, validate_ledger

class KnowledgeTests(unittest.TestCase):
    def setUp(self):
        self.ledger = json.loads((ROOT / "knowledge/research.json").read_text(encoding="utf-8"))
        self.registry = {r["id"]: r for r in json.loads((ROOT / "sources/registry.json").read_text(encoding="utf-8"))["sources"]}
        self.record = self.ledger["records"][0]

    def change(self, **kwargs):
        return dict(self.record, **kwargs)

    def test_real_reference(self):
        self.assertEqual(validate_ledger(self.ledger, self.registry)[0]["state"], "consistent_unverified")

    def test_invalid_source(self):
        with self.assertRaises(ValueError):
            validate(self.change(source_id="absent"), self.registry)

    def test_promotion_rejected(self):
        with self.assertRaises(ValueError):
            validate(self.change(verification_status="reproduced"), self.registry)

    def test_missing_scope(self):
        with self.assertRaises(ValueError):
            validate(self.change(mode=""), self.registry)

    def test_bad_date(self):
        with self.assertRaises(ValueError):
            validate(self.change(retrieved_at="2026-02-30"), self.registry)

    def test_same_upstream_not_double_counted(self):
        g = compare([self.record, self.change(id="other")])[0]
        self.assertEqual(g["known_upstream_families"], 1)
        self.assertIsNone(g["canonical_value"])

    def test_conflict_preserved(self):
        g = compare([self.record, self.change(id="other", value="2026-12-05")])[0]
        self.assertEqual(g["state"], "disputed")
        self.assertIsNone(g["canonical_value"])

    def test_region_and_patch_isolation(self):
        self.assertEqual(len(compare([self.record, self.change(id="cn", region="CN"), self.change(id="patch", patch="7.4")])), 3)

    def test_duplicate_claim(self):
        self.ledger["records"].append(copy.deepcopy(self.record))
        with self.assertRaises(ValueError):
            validate_ledger(self.ledger, self.registry)

    def test_future_retrieval(self):
        self.record["retrieved_at"] = (date.fromisoformat(self.ledger["as_of"]) + timedelta(days=1)).isoformat()
        with self.assertRaises(ValueError):
            validate_ledger(self.ledger, self.registry)

    def test_synthetic_not_live(self):
        with self.assertRaises(ValueError):
            validate(self.change(evidence_kind="synthetic", verification_status="synthetic"), self.registry)

    def test_unknown_not_numeric(self):
        with self.assertRaises(ValueError):
            validate(self.change(verification_status="unknown"), self.registry)

    def test_upstream_mismatch(self):
        with self.assertRaises(ValueError):
            validate(self.change(upstream_identity="other"), self.registry)

    def test_patch_pattern(self):
        for patch in ("7.3g", "7.3", "7.4", "unknown"):
            validate(self.change(patch=patch), self.registry)
        for patch in ("7x3g", "7.3gg", "7", "7.3.1"):
            with self.assertRaises(ValueError):
                validate(self.change(patch=patch), self.registry)
