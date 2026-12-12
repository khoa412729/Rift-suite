import unittest
from tools.check_research_batch import load
from tools.consumer_demand import ROOT, slug
from tools.r2_local_reader import read_originals
from tools.field_types import validate_field

class ItemBreadthTests(unittest.TestCase):
    def test_inventory_and_historical_scope(self):
        rec = load("knowledge/consumer_demand.json")["item_breadth_batch"]
        rows = load("knowledge/research.json")["records"][:rec["ledger_after"]]
        _, pack = read_originals(ROOT.parent / "laboratory", load("baseline/r2_manifest.json"))
        names = {"item:" + slug(n): n for n in pack["items"]}
        self.assertEqual(len(names), 175)
        self.assertEqual([r["id"] for r in rows[rec["ledger_before"]:]], rec["added_claim_ids"])
        prior = {(r["entity_id"], r["field"], r["patch"], r["region"], r["mode"], r["source_id"]) for r in rows[:rec["ledger_before"]]}
        for r in rows[rec["ledger_before"]:]:
            key = tuple(r[k] for k in ("entity_id", "field", "patch", "region", "mode", "source_id"))
            self.assertNotIn(key, prior)
            prior.add(key)
            validate_field(r)
            self.assertIn(r["entity_id"], names)
            self.assertEqual((r["region"], r["mode"], r["source_id"]), ("global", "standard_balance", "riot_global"))
        inv = rec["inventory"]
        self.assertEqual(len(inv), len(names))
        self.assertEqual({x["entity_id"] for x in inv}, set(names))
        for x in inv:
            ptr = x["inherited_pointer"]
            self.assertEqual(ptr["locator"], ["items", names[x["entity_id"]]])
            self.assertEqual(ptr["blob"], "daeb85e3e815c2e2d6a00bb7e3261c692064c8ee")
            self.assertNotIn("value", ptr)
            expected = sorted(r["id"] for r in rows if r["entity_id"] == x["entity_id"] and r["source_id"] == "riot_global" and r["value"] is not None)
            self.assertEqual(x["publisher_claim_ids"], expected)
            self.assertFalse(x["exact_ranked_admission"])
            self.assertEqual(len(x["open_questions"]), 3)
        self.assertEqual(rec["stats"]["after"]["publisher"], sum(bool(x["publisher_claim_ids"]) for x in inv))
        self.assertEqual(rec["remaining_publisher_missing"], [x["entity_id"] for x in inv if not x["publisher_claim_ids"]])
        self.assertEqual(rec["stats"]["exact_ranked_admissions"], 0)
