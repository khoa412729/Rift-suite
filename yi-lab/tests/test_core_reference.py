import unittest
from yilab.core_reference import query, INPUTS, BASELINE_BLOBS
from yilab.build_optimizer import optimize

class CoreReferenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.summary = query("summary")

    def test_full_reference_inventory(self):
        out = self.summary
        r = out["result"]
        self.assertEqual(set(out["source_blobs"]), set(INPUTS))
        self.assertEqual(out["changed_source_keys"], [k for k in INPUTS if out["source_blobs"][k] != BASELINE_BLOBS[k]])
        self.assertEqual(r["historical_items"], 175)
        self.assertEqual(r["runes"], 52)
        self.assertEqual(r["spells"], 9)
        self.assertEqual(len(r["yi_sections"]), 14)
        self.assertEqual(r["yi_acceptance"]["metrics"]["nominal_triples"], 81900)
        self.assertEqual(r["owner_formula_count"], 56)
        self.assertEqual(r["owner"]["unique_entity_scope_fields"], 1056)
        self.assertEqual(r["owner"]["entities"], 117)
        self.assertEqual(r["ledger_records"], sum(r["ledger_domains"].values()))
        if not out["changed_source_keys"]:
            self.assertEqual(r["ledger_records"], 3033)
            self.assertEqual(r["yi_individual_records"], 69)
            self.assertEqual(r["reported_changes"], 256)
        for k in ("canonical_admission", "runtime_activation_allowed", "client_verified", "release_admitted"):
            self.assertFalse(out[k])
        self.assertEqual(out["model_patch_unchanged"], "7.3g")
        print("YI_CORE_REFERENCE " + str({k:r[k] for k in ("ledger_records","yi_individual_records","historical_items","runes","spells","owner_formula_count","owner_component_count","owner_pair_count")}))

    def test_owner_priority_and_historical_conflicts(self):
        b = query("entity", entity_id="item:blade-of-the-ruined-king", field="effect.target_current_health_ratio_melee")["result"]
        self.assertEqual(b["owner_documentary"][0]["preferred_documentary_value"], .09)
        self.assertTrue(any(r["value"] == .08 for r in b["historical_or_other_scope"]))
        self.assertIsNone(b["canonical_value"])
        old = query("entity", entity_id="item:blade-of-the-ruined-king", field="effect.target_current_health_ratio_melee", patch="7.3g")["result"]
        self.assertFalse(old["owner_documentary"])
        self.assertTrue(old["owner_excluded_or_other_patch"])
        calc = query("formula", formula_id="bork_raw_on_hit_melee", inputs=[2000])["result"]
        self.assertAlmostEqual(calc["value"], 180)
        self.assertFalse(calc["applied_to_model"])
        self.assertEqual(query("formula", formula_id="bork_raw_on_hit_melee", inputs=[2000], monster=True)["result"]["value"], 100)

    def test_teleport_and_noncatalog(self):
        t = query("entity", entity_id="spell:teleport")["result"]
        self.assertFalse(t["owner_documentary"])
        self.assertTrue(t["owner_excluded_or_other_patch"])
        self.assertTrue(any(r["state"] == "mode_excluded" for r in t["owner_excluded_or_other_patch"]))
        self.assertEqual(t["yi_receipts"]["standard_overlay"]["standard_disposition"], "publisher_standard_balance_documentary_candidate")
        extra = query("entity", entity_id="item:fimbulwinter")["result"]
        self.assertEqual(extra["state"], "noncatalog_candidate_only")
        self.assertIsNone(extra["current_legal"])

    def test_section_and_yi_boundary(self):
        p = query("entity", entity_id="ability:master-yi-q")["result"]
        self.assertEqual(len(p["yi_receipts"]["internal_pairs"]), 4)
        s = query("section", name="master_yi_multi_component_exception_review", path=["routing_overlay"])["result"]
        self.assertEqual(s["reference"]["nominal"], 81900)
        g = query("section", name="item_rune_spell", path=["bounded_nonchampion_acceptance"])["result"]
        self.assertIsNotNone(g["reference"])
        for args in ({"operation":"entity","entity_id":"champion:jax"},
                     {"operation":"section","name":"ledger"},
                     {"operation":"build","items":["not a real item"]}):
            with self.assertRaises(ValueError):
                query(**args)

    def test_build_references_detached_and_no_rank_override(self):
        r = query("build", items=["Blade of the Ruined King","Death's Dance","Trinity Force"])["result"]
        self.assertFalse(r["applied_to_model"])
        self.assertEqual(len(r["items"]),3)
        self.assertTrue(all(x["canonical_value"] is None and not x["runtime_activation_allowed"] for x in r["items"]))
        spec = {"schema":1,"patch":"7.3g","lane":"components","pool":["Long Sword"],
                "budgets":[500],"max_items":1,"level":13,"e_rank":4,"r_rank":3,
                "targets":{"dummy":{"max_hp":10000,"armor":100,"mr":50}},
                "burst_ms":2000,"duration_ms":6000,"incoming":{"physical":1000,"magic":0,"true":0}}
        before = optimize(spec)
        query("build", items=["Long Sword"])
        self.assertEqual(optimize(spec), before)

    def test_exact_values_and_cli(self):
        import json
        import subprocess
        import sys
        from pathlib import Path
        t = query("entity", entity_id="spell:teleport", field="cooldown", patch="7.3h")["result"]
        self.assertTrue(any(r["id"] == "7.3h-teleport-cooldown" and r["value"] == 180 for r in t["exact_records"]))
        self.assertTrue(all(r["mode"] == "standard_balance" for r in t["exact_records"]))
        root = Path(__file__).resolve().parents[1]
        args = [sys.executable, "-m", "yilab.build_optimizer", "examples/build_optimizer.json"]
        ref = json.loads(subprocess.check_output(args + ["--core-reference"], cwd=root, text=True))
        baseline = json.loads(subprocess.check_output(args, cwd=root, text=True))
        evidence = ref.pop("core_reference")
        self.assertEqual(ref, baseline)
        self.assertEqual(len(evidence["result"]["items"]), 6)
        self.assertFalse(evidence["result"]["applied_to_model"])
