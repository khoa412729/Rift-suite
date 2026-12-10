import unittest
from collections import Counter
from tools.check_research_batch import load
from tools.item_rift_scope import (
    quantitative_catalog, evaluate_effect_reference as effect,
    evaluate_combat_reference as combat, combat_interaction_reference as interaction,
    COMBAT_REFERENCES
)


class QuantitativeItemExpansion(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.demand = load("knowledge/consumer_demand.json")
        cls.rows = load("knowledge/research.json")["records"]
        cls.catalog = quantitative_catalog(cls.rows, cls.demand)
        cls.receipt = cls.demand["item_rift_scope_followup"]["quantitative_expansion"]

    def test_exhaustive_disposition_and_source_counts(self):
        c, r = self.catalog, self.receipt
        self.assertEqual(len(c["items"]), r["catalog_candidates"])
        self.assertEqual(len({i["entity_id"] for i in c["items"]}), len(c["items"]))
        self.assertEqual(len(c["fields"]), r["exact_scope_field_groups"])
        self.assertEqual(sum(len(v["claim_ids"]) for v in c["fields"].values()), r["reviewed_numeric_claims"])
        self.assertEqual(Counter(v["kind"] for v in c["fields"].values()), r["field_group_kinds"])
        self.assertEqual(sum(bool(i["field_keys"]) for i in c["items"]), r["items_with_reviewed_quantitative_effect"])
        self.assertEqual(sum(i["disposition"] != "no_reviewed_quantitative_effect" for i in c["items"]), r["items_with_reviewed_or_staged_or_legacy_quantitative_reference"])
        self.assertEqual(len(COMBAT_REFERENCES), r["new_composite_keys"])
        self.assertEqual(len({s[0] for s in COMBAT_REFERENCES.values()}), r["new_composite_items"])
        self.assertTrue(all(i["current_shop_legal"] is None and i["current_complete_formula"] is None for i in c["items"]))
        self.assertFalse(c["runtime_activation_allowed"])
        for key, spec in COMBAT_REFERENCES.items():
            for field in spec[3]:
                self.assertIn((spec[0],spec[1],spec[2],field), c["fields"], key)

    def test_exact_formula_and_boundaries(self):
        c = self.catalog
        out = effect(c, "item:redemption", "7.0", "periodic_rift", "effect.salvation_periodic_heal", bonus_health=1000)
        self.assertAlmostEqual(out["result"],110)
        self.assertTrue(out["claim_ids"])
        self.assertFalse(out["runtime_activation_allowed"])
        for patch, variant in (("7.2","active_rift"),("7.0","active_rift"),("7.3h","periodic_rift")):
            with self.assertRaises(ValueError):
                effect(c, "item:redemption",patch,variant,"effect.salvation_periodic_heal",bonus_health=1000)
        with self.assertRaises(ValueError):
            effect(c,"item:iceborn-gauntlet","3.2a",None,"effect.spellblade_damage",publisher_attack_damage_unspecified=100,bonus_armor=100)
        self.assertEqual(effect(c,"item:kaenic-rookern","7.2c",None,"effect.shield_range")["result"],[50,150])
        with self.assertRaises(ValueError):
            effect(c,"item:kaenic-rookern","7.2c",None,"effect.shield_range",level=10)

    def test_composite_examples(self):
        c = self.catalog
        cases = [
            ("bork_7_3_melee",dict(target_current_health=1000,monster=False),85),
            ("bork_7_3_ranged",dict(target_current_health=5000,monster=True),100),
            ("bork_7_3h_coefficient",dict(target_current_health=1000),90),
            ("guinsoo_stack_bonus",dict(stacks=10),.32),
            ("terminus_dark_pen",dict(stacks=3),.3),
            ("yun_tal_crit",dict(eligible_attacks=200,ranged=True),.25),
            ("gargoyle_shield",dict(bonus_health=1000),1000),
            ("redemption_enemy_damage",dict(target_max_health=3000),300),
            ("locket_repeat_shield",dict(level_shield=300,repeat_within_window=True),150),
            ("goredrinker_heal",dict(total_ad=200,missing_health=500,eligible_targets=2),180),
            ("galeforce_total_damage",dict(level_damage=100,bonus_ad=100),135),
            ("chainlaced_shield",dict(level_shield=100,max_health=2000),200),
            ("seraph_awe",dict(max_mana=2000),40),
            ("harmonic_chain_shield",dict(original_shield=200),70),
            ("muramana_ability",dict(max_mana=2000,ranged=False),70),
            ("helia_storage",dict(existing_storage=50,eligible_pre_mitigation_damage=1000,level_cap=200),200),
            ("cryptbloom_heal",dict(ability_power=200),140),
            ("kaenic_shield_7_2c",dict(level_shield=100,max_health=1000),240),
            ("rapid_firecannon_range",dict(eligible_attack_range=600),150),
            ("sunfire_monster",dict(bonus_health=1000),45.5),
            ("rocketbelt_multi",dict(ability_power=100,same_target_hits=3),132),
        ]
        for key, args, expected in cases:
            with self.subTest(key=key):
                out = combat(c,key,**args)
                self.assertAlmostEqual(out["result"],expected)
                self.assertTrue(out["claim_ids"])
                self.assertFalse(out["current_gameplay_verified"])
        self.assertIsNone(combat(c,"immortal_treads_damage",health_ratio=.5,eligible_damage=100)["result"])
        for key, args in (("rocketbelt_multi",dict(ability_power=100,same_target_hits=8)),
                          ("kaenic_shield_7_2c",dict(level_shield=200,max_health=1000)),
                          ("guinsoo_stack_bonus",dict(stacks=1.5)),
                          ("muramana_ability",dict(max_mana=1000,ranged=1))):
            with self.assertRaises(ValueError):
                combat(c,key,**args)

    def test_all_composites_execute_with_valid_fixture(self):
        for key, spec in COMBAT_REFERENCES.items():
            entity, patch, variant, fields, types, _, _, _ = spec
            args = {k: (False if t=="bool" else "champion" if t=="target" else .25 if t=="ratio" else 1 if t=="count" else 100) for k,t in types.items()}
            for field in fields:
                v = self.catalog["fields"][(entity,patch,variant,field)]["value"]
                if isinstance(v,list):
                    for k in ("level_shield","level_damage","level_cap"):
                        if k in args:
                            args[k] = v[0]
            with self.subTest(key=key):
                self.assertFalse(combat(self.catalog,key,**args)["runtime_activation_allowed"])

    def test_direct_interactions_remain_conditional(self):
        c = self.catalog
        out = interaction(c,"death_dance_heal_under_mortal_reminder",bonus_ad=100,wounds_active=True)
        self.assertEqual(out["result"],{"raw_heal":90,"conditional_heal":45})
        self.assertFalse(out["current_interaction_admitted"])
        out = interaction(c,"death_dance_damage_partition",eligible_damage_taken=1000,ranged=True)
        self.assertAlmostEqual(sum(out["result"].values()),1000)
        self.assertAlmostEqual(out["result"]["deferred_component"],120)
        out = interaction(c,"muramana_attack_vs_ability",max_mana=2000,ranged=True)
        self.assertEqual(out["result"]["attack_only"],30)
        self.assertEqual(out["result"]["ability_only"],60)
        self.assertIsNone(out["result"]["empowered_attack_combined"])
        self.assertIsNone(interaction(c,"terminus_and_target_shred",stacks=3)["result"]["effective_resistance"])
