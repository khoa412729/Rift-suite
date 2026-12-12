import unittest
from yilab.core_reference import query, INPUTS, BASELINE_BLOBS, HELPERS, CORE, verify_helpers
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
        import json
        active = json.loads((CORE / INPUTS["backlog"]).read_text(encoding="utf-8"))["active_development"]
        self.assertEqual(r["yi_sections"], sorted(k for k in active if k.startswith("master_yi_")))
        required = ["master_yi_documentary_pairs_item_start","master_yi_first_batch","master_yi_individual_depth","master_yi_item_documentary_qa","master_yi_item_exception_depth","master_yi_item_residual_review","master_yi_item_role_depth","master_yi_ledger_integration","master_yi_multi_component_exception_review","master_yi_multi_component_family_review","master_yi_multi_component_start","master_yi_owner_client_intake_2026_12_12","master_yi_rune_documentary_review","master_yi_spell_documentary_review","master_yi_total_documentary_acceptance"]
        self.assertTrue(set(required) <= set(r["yi_sections"]))
        intake = query("section", name="master_yi_owner_client_intake_2026_12_12")["result"]["reference"]
        self.assertEqual(intake["counts"]["visually_reviewed"], 9)
        self.assertFalse(intake["runtime_activation_allowed"] or intake["release_admitted"])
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
        m = query("section", name="map_elements_phase", path=["final_source_gate_followup","metrics"])["result"]
        self.assertEqual(m["reference"]["formula_source_readthrough_probes"], 12)
        self.assertEqual(m["reference"]["current_admissions"], 0)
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


class ReviewedCoreBoundaryTests(unittest.TestCase):
    def test_helper_revision_guard_precedes_import(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from unittest.mock import patch
        self.assertEqual(verify_helpers(), HELPERS)
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name in HELPERS:
                p = root / name
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_bytes((CORE / name).read_bytes())
            with patch("yilab.core_reference.CORE", root):
                self.assertEqual(verify_helpers(), HELPERS)
                p = root / "tools/item_rift_scope.py"
                p.write_bytes(p.read_bytes() + b"\n# unreviewed helper change\n")
                from yilab.core_reference import _worker
                with self.assertRaisesRegex(ValueError, "helper revision changed.*item_rift_scope"):
                    _worker({"operation": "summary"})

    def test_conditional_adapter_still_rejects_source_drift(self):
        from yilab.conditional_core import reviewed
        ref = query("summary")
        self.assertIs(reviewed(ref), ref)
        with self.assertRaisesRegex(ValueError, "documentary inputs changed"):
            reviewed({**ref, "source_state": "changed_checkout_reference_only"})
        with self.assertRaisesRegex(ValueError, "documentary inputs changed"):
            reviewed({**ref, "canonical_admission": True})

    def test_owner_equipment_read_in_place(self):
        r = query("summary")["result"]["owner_equipment"]
        self.assertEqual((r["items2"], r["items3"], r["combined_identity_candidates"]), (69, 95, 177))
        b = query("entity", entity_id="item:blade-of-the-ruined-king", field="effect.target_current_health_ratio_melee")["result"]
        self.assertEqual(b["owner_equipment_documentary"]["items3"]["fields"][0]["value"], .09)
        old = query("entity", entity_id="item:blade-of-the-ruined-king", patch="7.3g")["result"]
        self.assertFalse(old["owner_equipment_documentary"])
        l = query("entity", entity_id="item:luden-s-echo", field="effect.additional_nearby_targets_max")["result"]
        self.assertEqual(l["owner_equipment_documentary"]["items3"]["fields"][0]["value"], 4)
        x = query("entity", entity_id="item:fimbulwinter")["result"]
        self.assertFalse(x["owner_equipment_documentary"]["items3"]["historical_strict_catalog_member"])
        self.assertIsNone(x["current_legal"])

    def test_items2_downstream_impact_preserved(self):
        r = query("entity", entity_id="item:zhonya-s-hourglass", field="effect.cooldown")["result"]
        row = r["owner_equipment_documentary"]["items2"]
        self.assertEqual(row["interaction_impact"]["field_routes"][0]["owner_value"], 90)
        self.assertEqual(row["interaction_impact"]["conditional_rules"], [])
        self.assertFalse(row["interaction_impact"]["current_admission"])
        full = query("entity", entity_id="item:goredrinker")["result"]["owner_equipment_documentary"]["items2"]
        rules = full["interaction_impact"]["conditional_rules"]
        self.assertTrue(rules[0]["downstream_review"])
        self.assertTrue(all(x["actual_result"] is None for x in rules[0]["downstream_review"]))
        old = query("entity", entity_id="item:zhonya-s-hourglass", field="effect.cooldown", patch="7.3g")["result"]
        self.assertFalse(old["owner_equipment_documentary"])
