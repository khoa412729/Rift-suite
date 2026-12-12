import unittest
from tools.owner_documentary import current, transform

class OwnerDocumentaryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.result = current()
        cls.rows = {(r["entity_id"], r["field"]): r for r in cls.result["rows"]}
    def test_all_captures_and_no_admission(self):
        s = self.result["summary"]
        self.assertEqual(s["drive_images"], 165)
        self.assertEqual(s["direct_attachments"], 1)
        self.assertGreater(s["input_field_observations"], 500)
        self.assertFalse(self.result["canonical_admission"])
        self.assertFalse(self.result["runtime_activation_allowed"])
        self.assertTrue(all(r["canonical_value"] is None for r in self.result["rows"]))
    def test_bork_history_and_owner_preference(self):
        row = self.rows["item:blade-of-the-ruined-king", "effect.target_current_health_ratio_melee"]
        self.assertEqual(row["preferred_documentary_value"], .09)
        self.assertIn("7.3h-bork-melee", row["matching_historical_claim_ids"])
        self.assertIn("7.3-bork-melee", row["different_historical_claim_ids"])
    def test_mode_and_ambiguity(self):
        teleport = [r for r in self.result["rows"] if r["entity_id"] == "spell:teleport"]
        self.assertTrue(teleport)
        self.assertTrue(all(r["state"] == "mode_excluded" and r["preferred_documentary_value"] is None for r in teleport))
        self.assertNotIn(("rune:grasp-of-the-undying", "damage.max_health_ratio"), self.rows)
        self.assertNotIn(("spell:smite", "cooldown"), self.rows)
        self.assertEqual(self.rows["spell:smite", "owner.cooldown_s"]["preferred_documentary_value"], 10)
        self.assertEqual(self.rows["spell:smite", "owner.spell_charge_interval_s"]["preferred_documentary_value"], 45)
    def test_conversions_and_source_conflicts(self):
        self.assertEqual(transform(.0033, "times100"), .33)
        self.assertEqual(transform(6, "minutes"), 360)
        self.assertEqual(transform([8,20], "second"), 20)
        self.assertEqual(self.rows["rune:lethal-tempo", "damage.bonus_as_scaling_melee"]["preferred_documentary_value"], .5)
        for field in ("owner.slayer_missing_health_heal_ratio_intro", "owner.slayer_missing_health_heal_ratio_detail"):
            r = self.rows["objective:ocean-dragon", field]
            self.assertIsNone(r["preferred_documentary_value"])
            self.assertTrue(r["source_conflict_review_required"])
    def test_all_observations_accounted(self):
        from tools.check_research_batch import load
        j = load("evidence/owner_client_tooltip_intake_2026-12-10.json")
        count = sum(len(e["facts"]) for f in j["folders"] for x in f["files"]
                    for e in x["sample"].get("entities", [x["sample"]]))
        count += sum(len(x["facts"]) for x in j["direct_owner_attachments"])
        self.assertEqual(self.result["summary"]["input_field_observations"], count)

    def test_field_specific_holds_and_distinct_wave_identity(self):
        self.assertEqual(self.rows["objective:ocean-dragon", "owner.soul_heal_base"]["preferred_documentary_value"], 250)
        self.assertEqual(self.rows["objective:elder-dragon", "owner.enemy_champion_execute_below_health_ratio"]["preferred_documentary_value"], .15)
        self.assertEqual(self.rows["mechanic:cannon-minion", "owner.first_spawn_s"]["preferred_documentary_value"], 50)
        self.assertEqual(self.rows["mechanic:siege-vehicle", "owner.first_spawn_s"]["preferred_documentary_value"], 675)
        self.assertEqual(self.rows["map:scryers-bloom", "owner.enemy_champion_reveal_s"]["preferred_documentary_value"], 3)
    def test_recorded_inventory_matches_native_projection(self):
        from tools.check_research_batch import load
        p = load("evidence/owner_client_tooltip_intake_2026-12-10.json")["reconciliation"]["inventory"]
        s = self.result["summary"]
        self.assertEqual(s["unique_entity_scope_fields"], p["unique_entity_scope_fields"])
        self.assertEqual(s["states"], p["states"])
        self.assertEqual(s["historical_links"], p["historical_claim_links"])
        self.assertEqual(s["matching_historical_links"], p["matching_historical_claim_links"])
        self.assertEqual(s["different_historical_links"], p["different_historical_claim_links"])

    def test_original_source_refinements(self):
        self.assertEqual(self.rows["map:honeyfruit", "owner.destroy_trigger"]["preferred_documentary_value"], "basic attack")
        self.assertEqual(self.rows["objective:ocean-dragon", "owner.soul_trigger"]["preferred_documentary_value"], "attack or ability hits enemy champion")
        self.assertEqual(self.rows["item:tear-of-the-goddess", "effect.mana_per_stack"]["preferred_documentary_value"], 5)
        self.assertEqual(self.rows["spell:smite", "burn.bonus_health_ratio"]["preferred_documentary_value"], .04)
    def test_utilization(self):
        from tools.owner_utilization import build, calculate
        from tools.check_research_batch import load
        j = load("evidence/owner_client_tooltip_intake_2026-12-10.json")
        r = build(self.result, j, load("knowledge/rune_spell_resolution.json"))
        m = j["reconciliation"]["inventory"]
        self.assertEqual(len(r["formula_recipes"]), m["conditional_formula_recipes"])
        self.assertEqual(len(r["component_references"]), m["rune_spell_components_with_owner_fields"])
        self.assertEqual(len(r["pair_references"]), m["rune_spell_pairs_with_both_components"])
        fs = {f["id"]: f for f in r["formula_recipes"]}
        self.assertEqual(calculate(fs["bork_raw_on_hit_melee"], [2000]), 180)
        self.assertEqual(calculate(fs["bork_raw_on_hit_melee"], [2000], monster=True), 100)
        self.assertEqual(calculate(fs["tear_mana_growth"], [200]), 700)
        self.assertAlmostEqual(calculate(fs["ocean_soul"], [100,200,500]), 398)
        self.assertAlmostEqual(calculate(fs["smite_bonus_hp_delta"], [500]), 20)
        self.assertTrue(all(x["actual_result"] is None for x in r["pair_references"]))
        self.assertFalse(r["canonical_admission"])
        with self.assertRaises(ValueError):
            calculate(fs["tear_mana_growth"], [1.5])

    def test_selection_and_extended_formula_bounds(self):
        from tools.owner_utilization import build, calculate
        from tools.check_research_batch import load
        j = load("evidence/owner_client_tooltip_intake_2026-12-10.json")
        self.assertEqual(j["reconciliation"]["inventory"]["rune_selection_contexts"], 52)
        self.assertEqual(self.rows["rune:electrocute", "owner.selection_screen"]["preferred_documentary_value"] if ("rune:electrocute", "owner.selection_screen") in self.rows else self.rows["rune:electrocute", "selection.path"]["preferred_documentary_value"], "keystone")
        self.assertEqual(self.rows["rune:nimbus-cloak", "owner.selection_screen"]["preferred_documentary_value"], "generic_minor_selection")
        self.assertEqual(self.rows["item:relic-shield", "owner.nearby_minion_death_trigger_when_charges"]["preferred_documentary_value"], 3)
        fs = {f["id"]: f for f in build(self.result,j,load("knowledge/rune_spell_resolution.json"))["formula_recipes"]}
        self.assertAlmostEqual(calculate(fs["legend_alacrity_total"], []), .21)
        self.assertAlmostEqual(calculate(fs["legend_bloodline_total"], []), .08)
        self.assertAlmostEqual(calculate(fs["smite_bonus_ap_delta"], [100]), 12)
        self.assertEqual(calculate(fs["electrocute_range"], [100,200]), [80,230])
        self.assertAlmostEqual(calculate(fs["lethal_tempo_melee_as"], [7]), .36)
        self.assertEqual(calculate(fs["support_tribute_gold_relic"], [3]), 195)


    def test_starter_and_support_owner_formula_boundaries(self):
        from tools.owner_utilization import build, calculate
        from tools.check_research_batch import load
        intake = load("evidence/owner_client_tooltip_intake_2026-12-10.json")
        fs = {f["id"]: f for f in build(self.result, intake,
                                        load("knowledge/rune_spell_resolution.json"))["formula_recipes"]}
        # Caller supplies already eligible triggers/intervals; no timing simulation.
        tear = fs["tear_mana_growth"]
        self.assertEqual([calculate(tear, [n]) for n in (0, 139, 140, 141)], [0, 695, 700, 700])
        self.assertEqual(calculate(fs["tear_mana_refund"], [100]), 10)
        for entity in ("bulwark-of-the-mountain", "black-mist-scythe"):
            for kind, increment, cap in (("health", 25, 250), ("ad", 2, 20), ("ap", 4, 40)):
                formula = fs[entity + "_" + kind]
                self.assertEqual([calculate(formula, [n]) for n in (0, 9, 10, 11)], [0, 9*increment, cap, cap])
                self.assertIn("not simultaneous", formula["conditions"])
        for entity in ("relic", "sickle"):
            formula = fs["support_tribute_gold_" + entity]
            self.assertEqual([calculate(formula, [n]) for n in (0, 1, 3)], [0, 65, 195])
            self.assertIn("no charge generation", formula["conditions"])
