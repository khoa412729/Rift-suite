import json
import unittest
from pathlib import Path
from tools.check_research_batch import load
from tools.r2_local_reader import read_originals

class MasterYiFirstBatchTests(unittest.TestCase):
    def test_reuse_and_documentary_boundaries(self):
        x = load("management/backlog.json")["active_development"]["master_yi_first_batch"]
        root = Path(__file__).resolve().parents[2]
        k, p = read_originals(root / "laboratory", load("baseline/r2_manifest.json"))
        yi = next(c for c in k["champions"] if c["name"] == "Master Yi")
        cat = json.loads((root / "yi-lab/data/catalog.json").read_text())["yi"]
        stats = json.loads((root / "yi-lab/data/yi_stats.json").read_text())
        self.assertEqual(cat, yi)
        self.assertEqual(stats["stats"], p["stats"]["Master Yi"])
        self.assertEqual(stats["growth"], p["growth"])
        self.assertEqual({s["slot"] for s in x["slots"]}, set("PQWER"))
        rows = {r["id"]: r for r in load("knowledge/research.json")["records"]}
        candidates = {r["id"]: r for r in x["source_review"]}
        self.assertEqual(len(candidates), 20)
        for s in x["slots"]:
            a = next(a for a in yi["abilities"] if a["slot"] == s["slot"])
            self.assertEqual(s["name"], a["name"])
            self.assertEqual(s["inherited_component_keys"], [c["key"] for c in a["scaling"]["components"]])
            self.assertTrue(all(rows[i]["entity_id"] == s["entity_id"] for i in s["core_existing_claim_ids"]))
            self.assertTrue(s["review_candidate_ids"])
            self.assertTrue(all(candidates[i]["entity_id"] == s["entity_id"] for i in s["review_candidate_ids"]))
            self.assertFalse(s["exact_current_admitted"])
        self.assertTrue(all(r["mode"] != "aaa_aram" and r["patch"] != "7.3h" for r in candidates.values()))
        self.assertTrue(all(r["state"] == "reference_candidate_not_ledger_admitted" for r in candidates.values()))
        self.assertFalse(x["runtime_activation_allowed"])
        self.assertFalse(x["release_admitted"])
        self.assertEqual(x["metrics"]["ledger_added"], 0)

    def test_existing_strategy_and_acceptance_pointers(self):
        x = load("management/backlog.json")["active_development"]["master_yi_first_batch"]
        root = Path(__file__).resolve().parents[2]
        claims = json.loads((root / "strategy/v1c/research/claims.json").read_text())["claims"]
        self.assertEqual(set(x["strategy_claim_ids"]), {r["id"] for r in claims if r["champion"] == "Master Yi"})
        cases = json.loads((root / "yi-lab/quality/acceptance_matrix.json").read_text())["cases"]
        self.assertEqual(set(x["acceptance_case_ids"]), {r["id"] for r in cases})
        self.assertTrue(x["external_empirical_deferred"])

    def test_integrated_publisher_references(self):
        from tools.research_lookup import lookup
        b = load("management/backlog.json")["active_development"]
        integration = b["master_yi_ledger_integration"]
        rows = load("knowledge/research.json")["records"]
        added = rows[integration["ledger_before"]:integration["ledger_after"]]
        self.assertEqual([r["id"] for r in added], integration["added_claim_ids"])
        self.assertEqual(len(added), 21)
        self.assertEqual({r["entity_id"] for r in added if r["field"] == "effect.rule"}, {"ability:master-yi-"+s for s in "pqwer"})
        for r in added:
            self.assertEqual(r["source_id"], "riot_global")
            self.assertNotEqual(r["patch"], "7.3h")
            self.assertIsNone(lookup(rows, r["entity_id"], r["field"], "7.3h", "global", "ranked")["canonical_value"])
        self.assertEqual(b["champion_phase_scope"]["inter_champion"]["status"], "deferred")
        self.assertFalse(b["champion_phase_scope"]["inter_champion"]["expand_existing"])
        self.assertFalse(integration["release_admitted"])

    def test_individual_depth_receipt(self):
        from tools.research_lookup import lookup
        from itertools import combinations
        b = load("management/backlog.json")["active_development"]
        x = b["master_yi_individual_depth"]
        rows = load("knowledge/research.json")["records"]
        added = rows[x["ledger_before"]:x["ledger_after"]]
        self.assertEqual([r["id"] for r in added], x["added_claim_ids"])
        self.assertEqual(len(added), 29)
        self.assertEqual(sum(r["source_id"] == "riot_global" for r in added), 15)
        self.assertEqual(sum(r["source_id"] == "wrpocket" for r in added), 14)
        by_id = {r["id"]: r for r in rows}
        self.assertEqual({(q["slot"], q["question_index"]) for q in x["questions"]}, {(s,i) for s in "PQWER" for i in range(3)})
        for q in x["questions"]:
            self.assertTrue(q["residual"])
            self.assertTrue(set(q["claim_ids"]) <= by_id.keys())
            self.assertFalse(q["exact_current_admitted"])
        self.assertEqual({q["pair"] for q in x["initial_intra_champion_routes"]}, {"+".join(p) for p in combinations("PQWER",2)})
        for r in added:
            self.assertIsNone(lookup(rows,r["entity_id"],r["field"],"7.3h","global","ranked")["canonical_value"])
        self.assertEqual(b["champion_phase_scope"]["inter_champion"]["status"], "deferred")
        self.assertFalse(x["release_admitted"])
        self.assertFalse(x["runtime_activation_allowed"])

    def test_documentary_pairs_and_item_start(self):
        from itertools import combinations
        b = load("management/backlog.json")["active_development"]
        x = b["master_yi_documentary_pairs_item_start"]
        self.assertEqual(x["individual"]["state"], "bounded_documentary_review_closed")
        self.assertEqual(x["individual"]["residuals_retained"], len(b["master_yi_individual_depth"]["questions"]))
        self.assertEqual({p["pair"] for p in x["pairs"]}, {"+".join(p) for p in combinations("PQWER", 2)})
        self.assertEqual(len(x["pairs"]), 10)
        rows = {r["id"] for r in load("knowledge/research.json")["records"]}
        for p in x["pairs"]:
            self.assertTrue(p["event"] and p["analysis"] and p["residual"])
            self.assertTrue(set(p["prior_refs"]) <= rows)
            self.assertIsNone(p["actual_result"])
            self.assertFalse(p["exact_current_admitted"])
        s = x["item_start"]
        cat = set(load("knowledge/consumer_demand.json")["item_rift_scope"]["catalog_ids"])
        rel = {r["id"] for r in load("knowledge/item_pair_resolution.json")["relations"]}
        self.assertEqual(len(cat), s["historical_catalog_count"])
        ids = {r["item_id"] for r in s["selected_items"]}
        self.assertEqual(len(ids), len(s["selected_items"]))
        self.assertTrue(ids <= cat)
        self.assertEqual(len(ids) + s["remaining_identity_count"], len(cat))
        for r in s["selected_items"]:
            self.assertTrue(set(r["slots"]) <= set("PQWER"))
            self.assertTrue(set(r["prior_relation_ids"]) <= rel)
            self.assertTrue(set(r["claim_ids"]) <= rows)
            self.assertIsNone(r["actual_result"])
            self.assertFalse(r["exact_current_admitted"])
        self.assertFalse(x["runtime_activation_allowed"] or x["release_admitted"])
        self.assertTrue(x["external_empirical_deferred"])
        self.assertEqual(b["champion_phase_scope"]["inter_champion"]["status"], "deferred")
