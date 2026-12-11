"""Regression for documentary Items 3 projection, source links and historical isolation."""
import unittest
from copy import deepcopy
from tools.check_research_batch import load
from tools.item_rift_scope import current_receipt, select
from tools.owner_items3 import SOURCE, owner_items3_documentary, item_row

class OwnerItems3Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.intake = load(SOURCE)
        cls.records = load("knowledge/research.json")["records"]
        cls.receipt = current_receipt(load("knowledge/consumer_demand.json"))

    def test_inventory_and_fields(self):
        p = owner_items3_documentary(self.intake, self.records, self.receipt)
        self.assertEqual(len(p["rows"]), 95)
        self.assertEqual(sum(r["historical_strict_catalog_member"] for r in p["rows"]), 94)
        self.assertEqual(sum(len(r["fields"]) for r in p["rows"]), 986)
        self.assertEqual(sum(len(r["recipe"]["component_identity_candidates"]) for r in p["rows"] if r["recipe"]), 224)
        self.assertEqual(len(p["tear_lineage"]), 4)
        self.assertTrue(all(x["charge_cap"] == 700 for x in p["tear_lineage"]))
        self.assertFalse(p["canonical_admission"] or p["runtime_activation_allowed"])
        self.assertIsNone(p["observed_patch"])

    def test_history_unchanged_and_candidates(self):
        before = select(self.records, self.receipt, "item:blade-of-the-ruined-king", "7.3h")
        p = owner_items3_documentary(self.intake, self.records, self.receipt)
        r = item_row(p, "item:luden-s-echo", "effect.additional_nearby_targets_max")
        self.assertEqual(r["fields"][0]["value"], 4)
        self.assertIsNone(r["canonical_value"])
        self.assertFalse(item_row(p, "item:fimbulwinter")["historical_strict_catalog_member"])
        with self.assertRaises(ValueError):
            select(self.records, self.receipt, "item:fimbulwinter", "7.3h")
        self.assertEqual(before, select(self.records, self.receipt, "item:blade-of-the-ruined-king", "7.3h"))

    def test_fail_closed(self):
        for change in ("scope", "locator", "route"):
            data = deepcopy(self.intake)
            if change == "scope":
                data["patch"] = "7.3h"
            elif change == "locator":
                data["observations"][0]["source_file_ids"] = ["missing"]
            else:
                data["reconciliation"]["effect_semantic_review"]["routes"][0]["owner_value"] = "tampered"
            with self.assertRaises(ValueError):
                owner_items3_documentary(data, self.records, self.receipt)
