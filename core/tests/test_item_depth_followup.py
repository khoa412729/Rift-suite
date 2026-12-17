import unittest
from tools.check_research_batch import load
from tools.field_types import validate_field

class ItemDepthFollowupTests(unittest.TestCase):
    def test_scopes_and_exclusivity(self):
        d = load("knowledge/consumer_demand.json")
        b = d["item_depth_followup"]
        rows = load("knowledge/research.json")["records"][:b["ledger_after"]]
        added = rows[b["ledger_before"]:]
        self.assertEqual([r["id"] for r in added], b["added_claim_ids"])
        prior = {(r["entity_id"], r["field"], r["patch"], r["region"], r["mode"], r["source_id"]) for r in rows[:b["ledger_before"]]}
        for r in added:
            validate_field(r)
            key = tuple(r[k] for k in ("entity_id", "field", "patch", "region", "mode", "source_id"))
            self.assertNotIn(key, prior)
            prior.add(key)
            self.assertEqual((r["region"], r["mode"], r["source_id"]), ("global", "standard_balance", "riot_global"))
        inv = b["inventory"]
        self.assertEqual(len(inv), 175)
        self.assertEqual({x["entity_id"] for x in inv}, {x["entity_id"] for x in d["item_breadth_batch"]["inventory"]})
        for x in inv:
            refs = [r for r in rows if r["entity_id"] == x["entity_id"] and r["source_id"] == "riot_global" and r["value"] is not None]
            self.assertEqual(x["has_publisher_reference"], bool(refs))
            self.assertEqual(x["has_publisher_rule"], any(r["field"] == "effect.rule" for r in refs))
            self.assertEqual(x["new_claim_ids"], [r["id"] for r in added if r["entity_id"] == x["entity_id"]])
            self.assertFalse(x["exact_ranked_admission"])
        for g in b["exclusive_groups"]:
            for e in g:
                matches = [r for r in added if r["entity_id"] == e and r["field"] == "effect.purchase_exclusivity"]
                self.assertEqual(len(matches), 1)
                self.assertEqual(set(matches[0]["value"]), set(g) - {e})
                self.assertEqual(matches[0]["patch"], "7.0")
        self.assertEqual(len(b["exclusive_groups"]), 8)
        self.assertEqual(b["stats"]["publisher_after"], sum(x["has_publisher_reference"] for x in inv))
        self.assertEqual(b["stats"]["publisher_after"], 175)
        self.assertEqual(b["stats"]["exact_ranked_admissions"], 0)
