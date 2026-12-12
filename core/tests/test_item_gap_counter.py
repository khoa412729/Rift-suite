import json
import unittest
from copy import deepcopy
from pathlib import Path
from tools.check_research_batch import load
from tools.item_rift_scope import single_item_profiles, apply_single_item_static_closure, single_item_inherited_profiles
from tools.item_gap_counter import single_item_gap_counter, DIMENSIONS


class ItemGapCounter(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.closure = load("knowledge/item_single_static_closure.json")
        cls.intake = load("evidence/owner_client_tooltip_intake_2026-12-10.json")
        review = load("knowledge/item_single_review.json")
        p = single_item_profiles(load("knowledge/research.json")["records"],
                                 load("knowledge/consumer_demand.json"), review)
        p = apply_single_item_static_closure(p, review, cls.closure)
        cls.projection = single_item_inherited_profiles(p, Path(__file__).resolve().parents[2] / "laboratory")
        cls.result = single_item_gap_counter(cls.projection, cls.closure, cls.intake)

    def test_conservation_and_measured_baseline(self):
        r, s = self.result, self.result["summary"]
        self.assertEqual(s["dimension_cells"], s["catalog_candidates"] * len(DIMENSIONS))
        self.assertEqual(len({c["id"] for c in r["cells"]}), s["dimension_cells"])
        self.assertEqual(sum(s["dimension_counts"].values()), s["dimension_cells"])
        self.assertEqual(sum(s["named_issue_counts"].values()), s["named_issues"])
        self.assertEqual(len({i["id"] for i in r["named_issues"]}), s["named_issues"])
        self.assertEqual(s["deduplicated_question_conflict_aliases"], 3)
        self.assertEqual(s["documentary_queue_closed"], not (s["active_document_cells"] or s["active_named_document_issues"] or s["applicability_pending_cells"] or s["owner_unmapped_item_images"]))
        self.assertFalse(s["current_admission"])
        self.assertFalse(s["runtime_activation_allowed"])
        print("ITEM_GAP_COUNTER " + json.dumps(s, sort_keys=True), flush=True)

    def test_owner_and_alias_scope(self):
        r = self.result
        self.assertIn("effect.target_current_health_ratio_melee", r["owner_visible_field_index"]["item:blade-of-the-ruined-king"])
        self.assertEqual(len(r["owner_visible_field_index"]["item:relic-shield"]["effect.tribute_charge_cap"]), 2)
        self.assertEqual(r["summary"]["owner_unmapped_item_images"], 0)
        self.assertIn("item:ring-of-revelation", r["owner_visible_field_index"])
        self.assertIn("item:bulwark-of-the-mountain", r["owner_visible_field_index"])
        i = next(x for x in r["named_issues"] if x["id"] == "item:blade-of-the-ruined-king|conflict|effect.target_current_health_ratio_melee")
        self.assertEqual(i["status"], "owner_visible_field_preferred")
        self.assertFalse(any(x["id"] == "item:sterak-s-gage|question|lifeline_cooldown_lineage" for x in r["named_issues"]))

    def test_disposition_requires_evidence(self):
        cl = deepcopy(self.closure)
        d = next(x for x in cl["gap_counter_policy"]["dimension_decisions"]
                 if x["id"] == "item:warmog-s-armor|all_effect_components")
        d["evidence"] = ["invalid"]
        with self.assertRaises(ValueError):
            single_item_gap_counter(self.projection, cl, self.intake)
        d["evidence"] = ["https://wrstats.app/en/items/warmogs-armor"]
        d.pop("community_fields")
        d["status"] = "document_review_required"
        r = single_item_gap_counter(self.projection, cl, self.intake)
        self.assertEqual(r["summary"]["active_document_cells"], self.result["summary"]["active_document_cells"] + 1)
        self.assertFalse(r["summary"]["documentary_queue_closed"])

    def test_no_implicit_passive_absence(self):
        by = {c["id"]: c for c in self.result["cells"]}
        self.assertEqual(by["item:b-f-sword|all_effect_components"]["status"], "source_limited")
        self.assertEqual(by["item:b-f-sword|timing_and_limits"]["status"], "source_limited")
        self.assertFalse(by["item:b-f-sword|all_effect_components"]["reviewed_card_omission"]["passive_absence_confirmed"])
        cl = deepcopy(self.closure)
        cl["gap_counter_policy"]["dimension_decisions"] = [d for d in cl["gap_counter_policy"]["dimension_decisions"] if not d["id"].startswith("item:b-f-sword|")]
        old = {c["id"]: c for c in single_item_gap_counter(self.projection, cl, self.intake)["cells"]}
        self.assertEqual(old["item:b-f-sword|all_effect_components"]["status"], "document_review_required")
        self.assertEqual(old["item:b-f-sword|timing_and_limits"]["status"], "applicability_pending")
        self.assertEqual(by["item:warmog-s-armor|patch_continuity"]["status"], "exact_current_deferred")
        self.assertTrue(all(not c["current_admission"] for c in self.result["cells"]))
        self.assertTrue(any(i["status"] == "empirical_detail_deferred" for i in self.result["named_issues"]))

    def test_inherited_acquisition_and_reviewed_owner_cells(self):
        r = self.result
        self.assertEqual(r["summary"]["by_dimension"]["recipe_or_upgrade"], {"reference_addressed": 177})
        self.assertEqual(r["summary"]["owner_mapped_item_images"], 22)
        self.assertEqual(r["summary"]["owner_mapped_items"], 15)
        by = {c["id"]: c for c in r["cells"]}
        self.assertEqual(by["item:ring-of-revelation|complete_stat_set"]["status"], "reference_addressed")
        self.assertEqual(by["item:ring-of-revelation|all_effect_components"]["status"], "source_limited")
        row = next(x for x in self.projection["rows"] if x["entity_id"] == "item:aether-wisp")
        self.assertTrue(row["inherited_recipe_arithmetic"]["arithmetic_valid"])
        self.assertFalse(row["inherited_recipe_arithmetic"]["current_admission"])
        self.assertNotIn("gold", row["inherited_recipe_arithmetic"])
        from tools.item_rift_scope import inherited_item_recipe_arithmetic
        pointer = {"state": "inherited_reference", "source_blob": "fixture", "source_path": "fixture", "locator": ["items", "x", "recipe"]}
        pack = {"items": {"x": {"recipe": ["a"], "gold": 800}, "a": {"gold": 500}},
                "combat": {"recipes": {"x": {"parts": ["a"], "combine": 300, "gold": 800, "patch": "7.3g"}}}}
        self.assertTrue(inherited_item_recipe_arithmetic(pack, pointer)["arithmetic_valid"])
        pack["combat"]["recipes"]["x"]["combine"] = 301
        self.assertFalse(inherited_item_recipe_arithmetic(pack, pointer)["arithmetic_valid"])

    def test_active_item_source_scopes(self):
        by = {r["entity_id"]: r for r in self.projection["rows"]}
        self.assertEqual(by["item:guardian-angel"]["final_community_reference"]["effect"]["revive_base_health_ratio"], .5)
        self.assertEqual(by["item:quicksilver-sash"]["final_community_reference"]["effect"]["activation_blocked_airborne"], True)
        self.assertEqual(by["item:zhonya-s-hourglass"]["final_community_reference"]["effect"]["cooldown_seconds"], 90)
        self.assertTrue(any(c["field"] == "effect.cooldown" for c in by["item:zhonya-s-hourglass"]["depth_conflicts"]))
        self.assertTrue(any(c["field"] == "effect.heal_eligible_target" for c in by["item:redemption"]["depth_conflicts"]))
        self.assertEqual(by["item:shurelya-s-battlesong"]["final_community_reference"]["combine_gold"], 650)
        self.assertTrue(all(r["current_complete_formula"] is None for r in by.values()))
        self.assertTrue(any(i["id"] == "item:zhonya-s-hourglass|conflict|effect.cooldown"
                            and i["status"] == "source_limited" for i in self.result["named_issues"]))

    def test_publisher_component_questions_remain_open(self):
        cells = {c["id"]: c for c in self.result["cells"]}
        self.assertEqual(cells["item:fiendhunter-bolts|activation_and_targets"]["status"], "reference_addressed")
        self.assertEqual(cells["item:manamune|timing_and_limits"]["status"], "reference_addressed")
        self.assertEqual(cells["item:muramana|timing_and_limits"]["status"], "reference_addressed")
        q = next(x for x in self.result["named_issues"] if x["id"] == "item:dusk-and-dawn|question|publisher_detail_dusk_and_dawn")
        self.assertEqual(q["status"], "source_limited")
        self.assertEqual(q["source_patch"], "7.3")
        row = next(r for r in self.projection["rows"] if r["entity_id"] == "item:luden-s-echo")
        self.assertEqual(next(p["parameters"]["damage_base"] for p in row["publisher_depth"] if p["source_patch"] == "7.3f"), 80)
        bad = deepcopy(self.closure)
        bad["gap_counter_policy"]["publisher_questions"][0]["source_locator"] = "invalid"
        with self.assertRaises(ValueError):
            single_item_gap_counter(self.projection, bad, self.intake)

    def test_explicit_publisher_dimension_review_scope(self):
        cells = {c["id"]: c for c in self.result["cells"]}
        item = cells["item:phantom-dancer|activation_and_targets"]
        self.assertEqual(item["status"], "reference_addressed")
        self.assertEqual(item["reviewed_publisher_reference"]["source_patch"], "7.3")
        self.assertFalse(item["reviewed_publisher_reference"]["current_admission"])
        self.assertEqual(cells["item:relic-shield|exceptions_and_variants"]["status"], "reference_addressed")
        bad = deepcopy(self.closure)
        d = next(x for x in bad["gap_counter_policy"]["dimension_decisions"] if x["id"] == item["id"])
        d["publisher_patch"] = "7.2"
        with self.assertRaises(ValueError):
            single_item_gap_counter(self.projection, bad, self.intake)
        bad = deepcopy(self.closure)
        d = next(x for x in bad["gap_counter_policy"]["dimension_decisions"] if x["id"] == item["id"])
        d["evidence"] = ["https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2/"]
        with self.assertRaises(ValueError):
            single_item_gap_counter(self.projection, bad, self.intake)

    def test_explicit_rule_and_card_dimension_review_scope(self):
        cells = {c["id"]: c for c in self.result["cells"]}
        self.assertEqual(cells["item:echoes-of-helia|exceptions_and_variants"]["status"], "reference_addressed")
        self.assertFalse(cells["item:warmog-s-armor|timing_and_limits"]["reviewed_effect_reference"]["current_admission"])
        for key, field, bad_value in [("item:echoes-of-helia|exceptions_and_variants", "reviewed_rule_claim", "invalid"),
                                      ("item:warmog-s-armor|timing_and_limits", "community_fields", ["not_a_field"])]:
            cl = deepcopy(self.closure)
            d = next(x for x in cl["gap_counter_policy"]["dimension_decisions"] if x["id"] == key)
            d[field] = bad_value
            with self.assertRaises(ValueError):
                single_item_gap_counter(self.projection, cl, self.intake)

    def test_wave6_card_details(self):
        by = {r["entity_id"]: r for r in self.projection["rows"]}
        cells = {c["id"]: c for c in self.result["cells"]}
        self.assertEqual(by["item:thornmail"]["final_community_reference"]["effect"]["thorns_bonus_health_ratio"], .01)
        self.assertEqual(by["item:rod-of-ages"]["final_community_reference"]["effect"]["stack_interval_seconds"], 35)
        self.assertEqual(by["item:archangel-s-staff"]["final_community_reference"]["source_patch"], "7.3h")
        self.assertEqual(cells["item:lich-bane|timing_and_limits"]["status"], "reference_addressed")
        self.assertTrue(any(i["field"] == "maw_cooldown_70_vs_publisher_75_lineage" and i["status"] == "source_limited" for i in self.result["named_issues"]))

    def test_wave7_card_omission_not_passive_absence(self):
        cells = {c["id"]: c for c in self.result["cells"]}
        self.assertEqual(cells["item:recurve-bow|all_effect_components"]["status"], "reference_addressed")
        self.assertEqual(cells["item:forbidden-idol|all_effect_components"]["status"], "source_limited")
        self.assertEqual(self.result["summary"]["applicability_pending_cells"], 0)
        cl = deepcopy(self.closure)
        d = next(x for x in cl["gap_counter_policy"]["dimension_decisions"] if x["id"] == "item:b-f-sword|all_effect_components")
        d["status"] = "reference_addressed"
        with self.assertRaises(ValueError):
            single_item_gap_counter(self.projection, cl, self.intake)

    def test_wave8_targeted_mechanism_facts_and_limits(self):
        cells = {c["id"]: c for c in self.result["cells"]}
        mur = cells["item:muramana|timing_and_limits"]["reviewed_targeted_mechanism"]
        self.assertEqual(mur["facts"]["shock_max_triggers_per_attack_or_cast_per_same_champion"], 1)
        self.assertFalse(mur["current_admission"])
        self.assertEqual(cells["item:hullbreaker|timing_and_limits"]["reviewed_targeted_mechanism"]["facts"]["skipper_attack_count"], 4)
        self.assertEqual(cells["item:banshee-s-veil|exceptions_and_variants"]["status"], "source_limited")
        self.assertEqual(cells["item:plated-steelcaps|timing_and_limits"]["reviewed_targeted_mechanism"]["facts"]["champion_basic_attack_damage_reduction_ratio"], .10)
        self.assertEqual(sum(self.result["summary"]["by_dimension"][d].get("document_review_required", 0)
                             for d in ("all_effect_components", "activation_and_targets", "timing_and_limits", "exceptions_and_variants")), 0)
        for mutation in ("scope", "source", "status"):
            bad = deepcopy(self.closure)
            review = next(r for r in bad["gap_counter_policy"]["targeted_mechanism_reviews"] if r["entity_id"] == "item:muramana")
            if mutation == "scope": review["map"] = "howling_abyss"
            elif mutation == "source": review["sources"][0]["source_locator"] = "https://wrstats.app/en/items/manamune"
            else: review["dimensions"]["timing_and_limits"]["status"] = "source_limited"
            with self.assertRaises(ValueError):
                single_item_gap_counter(self.projection, bad, self.intake)

    def test_wave9_stat_card_fields_and_candidate_scope(self):
        cells = {c["id"]: c for c in self.result["cells"]}
        ref = cells["item:kaenic-rookern|complete_stat_set"]["reviewed_stat_card"]
        self.assertEqual(ref["stats"]["stats.health_regen_ratio"], 1)
        self.assertIn("stats.health_regen_ratio", ref["inherited_field_comparison"]["card_only_fields"])
        for entity in ("item:fimbulwinter", "item:mejai-s-soulstealer"):
            cell = cells[entity + "|identity_and_availability"]
            self.assertEqual(cell["status"], "source_limited")
            self.assertIsNone(cell["reviewed_stat_card"]["current_shop_legal"])
        self.assertEqual(cells["item:muramana|price"]["reviewed_stat_card"]["displayed_total_gold"], 2900)
        self.assertEqual(cells["item:gluttonous-greaves|complete_stat_set"]["reviewed_stat_card"]["stats"], {"stats.movement_speed_flat": 45})
        self.assertEqual(self.result["summary"]["by_dimension"]["complete_stat_set"].get("document_review_required", 0), 0)
        for mutation in ("wrong_identity", "current", "bad_fields"):
            bad = deepcopy(self.closure)
            r = next(x for x in bad["gap_counter_policy"]["stat_card_reviews"] if x["entity_id"] == "item:kaenic-rookern")
            if mutation == "wrong_identity": r["source_locator"] = "https://wrstats.app/en/items/force-of-nature"
            elif mutation == "current": r["current_admission"] = True
            else: r["stats"]["stats.unknown"] = 1
            with self.assertRaises(ValueError):
                single_item_gap_counter(self.projection, bad, self.intake)

    def test_wave10_named_card_question_scope(self):
        issues = {i["id"]: i for i in self.result["named_issues"]}
        arch = issues["item:archangel-s-staff|question|publisher_detail_archangel_s_staff"]
        self.assertEqual(arch["status"], "source_limited")
        self.assertFalse(arch["reviewed_named_card"]["current_admission"])
        mur = issues["item:muramana|question|publisher_detail_muramana"]
        self.assertEqual(mur["status"], "source_limited")
        self.assertIn("distinct-target", mur["reviewed_named_card"]["remaining"])
        self.assertFalse(mur["reviewed_named_card"]["gameplay_verified"])
        self.assertEqual(self.result["summary"]["active_document_cells"], 0)
        cl = deepcopy(self.closure)
        cl["gap_counter_policy"]["issue_decisions"] = [
            d for d in cl["gap_counter_policy"]["issue_decisions"]
            if "named_card_review" not in d]
        before = single_item_gap_counter(self.projection, cl, self.intake)
        count = sum("named_card_review" in d for d in self.closure["gap_counter_policy"]["issue_decisions"])
        self.assertEqual(before["summary"]["active_named_document_issues"] -
                         self.result["summary"]["active_named_document_issues"], count)
        self.assertEqual(before["summary"]["dimension_counts"], self.result["summary"]["dimension_counts"])
        for mutation in ("wrong_item", "wrong_mode", "current", "hidden_limit", "wrong_publisher"):
            bad = deepcopy(self.closure)
            d = next(d for d in bad["gap_counter_policy"]["issue_decisions"] if d["id"] == mur["id"])
            review = d["named_card_review"]
            if mutation == "wrong_item":
                review["source_locator"] = "https://wrstats.app/en/items/manamune"
                d["evidence"][1] = review["source_locator"]
            elif mutation == "wrong_mode":
                review["mode"] = "aram"
            elif mutation == "current":
                review["current_admission"] = True
            elif mutation == "hidden_limit":
                d["status"] = "reference_addressed"
            else:
                d["evidence"][0] = "https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2/"
            with self.assertRaises(ValueError):
                single_item_gap_counter(self.projection, bad, self.intake)

    def test_wave11_named_existing_review_and_scope(self):
        r = self.result
        s = r["summary"]
        self.assertEqual(s["active_named_document_issues"], 0)
        self.assertEqual(s["active_document_cells"], 0)
        self.assertEqual(s["named_issue_counts"]["source_limited"], 147)
        self.assertEqual(s["named_issue_counts"]["reference_addressed"], 7)
        self.assertTrue(s["documentary_queue_closed"])
        self.assertFalse(s["current_admission"])
        self.assertFalse(s["runtime_activation_allowed"])
        by = {i["id"]: i for i in r["named_issues"]}
        decisions = [d for d in self.closure["gap_counter_policy"]["issue_decisions"]
                     if "named_existing_review" in d]
        self.assertEqual(len(decisions), 121)
        self.assertTrue(all(by[d["id"]]["status"] == "source_limited"
                            for d in decisions))
        self.assertTrue(all(not by[d["id"]]["reviewed_existing_reference"]["current_admission"]
                            for d in decisions))
        sheen = by["item:sheen|question|structure_damage_multiplier"]["reviewed_existing_reference"]
        self.assertTrue(sheen["facts"]["structure_damage_reduced"])
        self.assertEqual(sheen["supplemental_reference"]["structure_damage_multiplier"], .5)
        self.assertEqual(sheen["supplemental_reference"]["source_patch"], "unknown")
        bork = by["item:blade-of-the-ruined-king|owner_unknown|three-hit tracking window and reset"]
        self.assertEqual(bork["reviewed_existing_reference"]["facts"]["effect.trigger_hits"], 3)
        cl = deepcopy(self.closure)
        cl["gap_counter_policy"]["issue_decisions"] = [
            d for d in cl["gap_counter_policy"]["issue_decisions"]
            if "named_existing_review" not in d]
        before = single_item_gap_counter(self.projection, cl, self.intake)
        self.assertEqual(before["summary"]["active_named_document_issues"], 121)
        self.assertEqual(before["summary"]["dimension_counts"], s["dimension_counts"])
        for mutation in ("wrong_field", "wrong_item", "wrong_scope", "current", "hidden_limit"):
            bad = deepcopy(self.closure)
            d = next(d for d in bad["gap_counter_policy"]["issue_decisions"]
                     if d["id"] == "item:sheen|question|structure_damage_multiplier")
            review = d["named_existing_review"]
            if mutation == "wrong_field": review["fields"] = ["invented"]
            elif mutation == "wrong_item":
                review["supplemental_reference"]["source_locator"] = "https://wiki.leagueoflegends.com/en-us/WR%3ATrinity_Force"
            elif mutation == "wrong_scope": review["mode"] = "aram"
            elif mutation == "current": review["current_admission"] = True
            else: review["remaining"] = ""
            with self.assertRaises(ValueError):
                single_item_gap_counter(self.projection, bad, self.intake)


    def test_operational_matched_wave11_routing_not_knowledge_gain(self):
        from tools.item_gap_counter import compare_review_snapshots
        cl = deepcopy(self.closure)
        cl["gap_counter_policy"]["issue_decisions"] = [
            d for d in cl["gap_counter_policy"]["issue_decisions"]
            if "named_existing_review" not in d]
        before = single_item_gap_counter(self.projection, cl, self.intake)
        report = compare_review_snapshots(before, self.result)
        issues = report["populations"]["named_issues"]
        self.assertEqual(issues["source_limited_from_active"], 121)
        self.assertEqual(issues["reference_addressed_from_active"], 0)
        self.assertEqual(issues["added"], 0)
        self.assertEqual(issues["removed"], 0)
        self.assertEqual(issues["reopened_to_active"], 0)
        self.assertEqual(report["populations"]["cells"]["unchanged"],
                         self.result["summary"]["dimension_cells"])
        self.assertIsNone(report["knowledge_gain"])
        self.assertIsNone(report["exact_current_admission_gain"])
        print("MATCHED_REVIEW_TRANSITIONS " + json.dumps(report, sort_keys=True), flush=True)

    def test_operational_transition_identity_and_conservation(self):
        from tools.item_gap_counter import compare_review_snapshots
        def row(i, status):
            return {"id": i, "status": status}
        a = {"cells": [row("a", "document_review_required"),
                       row("b", "source_limited"), row("gone", "source_limited")],
             "named_issues": []}
        b = {"cells": [row("a", "reference_addressed"),
                       row("b", "document_review_required"), row("new", "reference_addressed")],
             "named_issues": []}
        r = compare_review_snapshots(a, b)["populations"]["cells"]
        self.assertEqual((r["matched"], r["added"], r["removed"]), (2, 1, 1))
        self.assertEqual(r["reference_addressed_from_active"], 1)
        self.assertEqual(r["reopened_to_active"], 1)
        self.assertEqual(sum(x["count"] for x in r["transitions"]), r["matched"])
        b["cells"].append(b["cells"][0])
        with self.assertRaises(ValueError):
            compare_review_snapshots(a, b)
