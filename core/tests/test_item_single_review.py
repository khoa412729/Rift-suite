import unittest
from copy import deepcopy
from collections import Counter
from tools.check_research_batch import load
from tools.item_rift_scope import single_item_profiles


class SingleItemReview(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.records = load("knowledge/research.json")["records"]
        cls.demand = load("knowledge/consumer_demand.json")
        cls.review = load("knowledge/item_single_review.json")
        cls.result = single_item_profiles(cls.records, cls.demand, cls.review)
        cls.by = {r["entity_id"]: r for r in cls.result["rows"]}

    def test_coverage_and_admission_boundary(self):
        self.assertEqual(len(self.by), 177)
        self.assertEqual({k for k,v in self.by.items() if not v["strict_identity"]},
                         {"item:fimbulwinter", "item:mejai-s-soulstealer"})
        counts = Counter(r["effect_disposition"] for r in self.by.values())
        self.assertEqual(counts["quantitative_reference"], 136)
        self.assertEqual(counts["unresolved_effect_source"], 5)
        self.assertEqual(sum(counts.values()), 177)
        self.assertTrue(all(r["current_shop_legal"] is None and r["current_complete_formula"] is None
                            and not r["current_passive_absent_confirmed"] for r in self.by.values()))
        self.assertFalse(self.result["runtime_activation_allowed"])

    def test_recipes_and_modifier_references(self):
        self.assertEqual(sum(r["historical_recipe"] is not None for r in self.by.values()), 19)
        trinity = self.by["item:trinity-force"]["historical_recipe"]
        self.assertEqual(trinity["total_gold"], 3333)
        self.assertEqual(trinity["source_patch"], "7.3")
        pd = self.by["item:phantom-dancer"]["historical_recipe"]
        self.assertEqual(sum(c["entity_id"] == "item:dagger" for c in pd["components"]), 2)
        self.assertEqual(self.by["item:forbidden-idol"]["historical_static_modifiers"][0]["value"], .06)
        self.assertEqual(self.by["item:vampiric-scepter"]["historical_static_modifiers"][0]["value"], .08)

    def test_residual_and_latest_patch(self):
        self.assertEqual(sum(r["unresolved_effect"] is not None for r in self.by.values()), 5)
        for row in self.review["target_patch_fields"]:
            match = [r for r in self.by[row["entity_id"]]["delta_references"]
                     if r["field"] == row["field"] and r["source_patch"] == "7.3h"]
            self.assertEqual(len(match), 1)
            self.assertEqual(match[0]["announced_value"], row["value"])
        self.assertIsNone(self.by["item:sheen"]["current_complete_formula"])
        self.assertTrue(self.by["item:sheen"]["rule_claim_ids"])

    def test_reject_wrong_scope_or_recipe(self):
        for mutation in ("map", "total", "admission", "residual"):
            bad = deepcopy(self.review)
            if mutation == "map":
                bad["map"] = "howling_abyss"
            elif mutation == "total":
                bad["recipes"][0]["total_gold"] += 1
            elif mutation == "admission":
                bad["static_modifiers"][0]["current_admission"] = True
            else:
                bad["residual_effects"].pop()
            with self.assertRaises(ValueError):
                single_item_profiles(self.records, self.demand, bad)

    def test_actual_pinned_r2_pointer_profiles(self):
        from pathlib import Path
        from tools.item_rift_scope import single_item_inherited_profiles, inherited_trinity_spellblade_reference
        root = Path(__file__).resolve().parents[2] / "laboratory"
        joined = single_item_inherited_profiles(self.result, root)
        counts = {}
        for field in ("gold", "stats", "recipe", "effect", "category"):
            counts[field] = Counter(r["inherited_r2_pointers"][field]["state"] for r in joined["rows"])
        for field, known in (("gold",172),("stats",175),("recipe",117),("effect",140),("category",175)):
            self.assertEqual(counts[field]["inherited_reference"], known)
            self.assertEqual(counts[field]["unknown_identity"], 2)
            self.assertEqual(sum(counts[field].values()), 177)
        self.assertTrue(all("numeric_value" not in hit for row in joined["rows"]
                            for hit in row["inherited_r2_pointers"].values()))
        self.assertFalse(joined["inherited_values_exported"])
        self.assertEqual(inherited_trinity_spellblade_reference(root,base_ad=100,eligible_hit=True)["result"],200)
        self.assertEqual(inherited_trinity_spellblade_reference(root,base_ad=100,eligible_hit=False)["result"],0)
        self.assertFalse(inherited_trinity_spellblade_reference(root,base_ad=100,eligible_hit=True)["current_gameplay_verified"])
        with self.assertRaises(ValueError):
            inherited_trinity_spellblade_reference(root,base_ad=-1,eligible_hit=True)
        with self.assertRaises(ValueError):
            inherited_trinity_spellblade_reference(root,base_ad=100,eligible_hit=1)

    def test_community_reference_coverage_and_arithmetic(self):
        from tools.item_rift_scope import evaluate_community_single_item_reference as ev
        self.assertEqual(sum(r["community_reference"] is not None for r in self.by.values()),5)
        self.assertEqual(sum(r["has_any_quantitative_reference"] for r in self.by.values()),141)
        self.assertEqual(sum(len(r["community_arithmetic_keys"]) for r in self.by.values()),7)
        cases = [
            ("catalyst_mana",dict(eligible_champion_damage=200),30),
            ("catalyst_heal",dict(eligible_mana_spent=20),4),
            ("catalyst_heal",dict(eligible_mana_spent=100),15),
            ("sheen_spellblade",dict(base_ad=100,eligible_non_structure_hit=True),100),
            ("sheen_spellblade",dict(base_ad=100,eligible_non_structure_hit=False),0),
            ("trinity_spellblade",dict(base_ad=100,eligible_non_structure_hit=True),200),
            ("trinity_movement",dict(eligible_hit=True,ranged=False),20),
            ("trinity_movement",dict(eligible_hit=True,ranged=True),10),
            ("spectre_regen_bonus",dict(eligible_regen_basis=10,active=True),15),
            ("warden_slow_term",dict(eligible_attack_speed_basis=2,active=True),.3),
        ]
        for key, inputs, expected in cases:
            with self.subTest(key=key,inputs=inputs):
                out = ev(self.review,key,**inputs)
                self.assertAlmostEqual(out["result"],expected)
                self.assertEqual(out["source_patch"],"7.3g")
                self.assertEqual(out["evidence_kind"],"community_reference")
                self.assertIsNone(out["current_complete_formula"])
                self.assertFalse(out["runtime_activation_allowed"])

    def test_community_reference_rejection(self):
        from tools.item_rift_scope import evaluate_community_single_item_reference as ev
        for field,value in (("map","howling_abyss"),("source_patch","7.3h"),("current_admission",True),
                            ("source_id","riot_global"),("upstream_independence","independent")):
            bad = deepcopy(self.review)
            bad["community_reference_review"]["rows"][0][field] = value
            with self.assertRaises(ValueError):
                single_item_profiles(self.records,self.demand,bad)
        with self.assertRaises(ValueError):
            ev(self.review,"catalyst_mana",eligible_champion_damage=-1)
        with self.assertRaises(ValueError):
            ev(self.review,"sheen_spellblade",base_ad=100,eligible_non_structure_hit=1)
        with self.assertRaises(ValueError):
            ev(self.review,"sheen_spellblade",base_ad=100,eligible_non_structure_hit=True,structure=True)
