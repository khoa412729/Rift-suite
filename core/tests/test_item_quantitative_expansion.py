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


    def test_rule_coverage_and_source_binding(self):
        from tools.item_rift_scope import rule_quantitative_catalog, RULE_COMBAT_REFERENCES, STAGED_COMBAT_REFERENCES, evaluate_rule_combat_reference as ev
        c = rule_quantitative_catalog(self.rows,self.demand,self.catalog)
        receipt = self.demand["item_rift_scope_followup"]["quantitative_rule_expansion"]
        self.assertEqual(len(c["items"]),177)
        self.assertEqual(len(RULE_COMBAT_REFERENCES),receipt["rule_composite_keys"])
        self.assertEqual(len(STAGED_COMBAT_REFERENCES),receipt["staged_composite_keys"])
        self.assertEqual(sum(i["has_quantitative_reference"] for i in c["items"]),receipt["items_with_any_quantitative_reference"])
        self.assertEqual({i["entity_id"] for i in c["items"] if not i["has_quantitative_reference"]},set(receipt["unresolved_catalog_candidates"]))
        self.assertEqual(len(c["staged"]),receipt["staged_source_receipts"])
        self.assertTrue(all(i["current_complete_formula"] is None for i in c["items"]))
        for key, spec in RULE_COMBAT_REFERENCES.items():
            args = {k:False if t=="bool" else "champion" if t=="target" else .3 if t=="ratio" else 1 if t in ("count","level") else 100 for k,t in spec[5].items()}
            overrides = {"liandry_torment_bounds":{"published_ratio":.02},"oceanid_shield_bounds":{"published_reduction_ratio":.45},"serpent_4_4_shield_bounds":{"published_reduction_ratio":.45},"bloodthirster_overheal":{"level_cap":200},"guardian_angel_mana":{"max_mana":100,"mana_before":50},"essence_spellblade":{"crit_scaled_damage":40}}
            args.update(overrides.get(key,{}))
            with self.subTest(key=key):
                out=ev(c,key,**args)
                self.assertFalse(out["runtime_activation_allowed"])
                self.assertEqual(out["source"]["claim_id"],spec[3])
        for key, spec in STAGED_COMBAT_REFERENCES.items():
            args = {k:False if t=="bool" else .05 if t=="ratio" else 1 if t=="count" else 100 for k,t in spec[1].items()}
            args.update({"bami_4_1_burn":{"level_damage":15},"maw_7_0_shield":{"level_shield":300,"magic_damage":True},"mantle_7_3_health_gain":{"level_health_gain":250},"mantle_7_3_total_heal":{"level_heal":300},"shieldbow_7_3_lifeline":{"level_shield":400,"lifeline_ready":True}}.get(key,{}))
            with self.subTest(key=key):
                self.assertFalse(ev(c,key,**args)["runtime_activation_allowed"])

    def test_rule_arithmetic_and_interaction_boundaries(self):
        from tools.item_rift_scope import rule_quantitative_catalog, evaluate_rule_combat_reference as ev, rule_interaction_reference as it
        c=rule_quantitative_catalog(self.rows,self.demand,self.catalog)
        def val(key,**x): return ev(c,key,**x)["result"]
        self.assertAlmostEqual(val("essence_spellblade",base_ad=100,crit_scaled_damage=40),175)
        with self.assertRaises(ValueError):
            val("essence_spellblade",base_ad=100,crit_scaled_damage=81)
        self.assertAlmostEqual(val("radiant_max_health_gain",max_health_before=2000),250)
        self.assertAlmostEqual(val("radiant_heal_tick",owner_max_health_basis=2000,ranged=True),30)
        self.assertAlmostEqual(val("radiant_7_0a_heal_term",owner_max_health_basis=2000),50)
        self.assertAlmostEqual(val("mantle_7_3_total_heal",level_heal=300,bonus_armor=100,bonus_mr=50,bonus_health=1000),630)
        self.assertEqual(val("nashor_gnaw",bonus_ap=200),55)
        self.assertAlmostEqual(val("navori_remaining_cd",remaining_basic_ability_cd=10),8.5)
        self.assertEqual(val("eclipse_shield",bonus_ad=100,ranged=True),88)
        self.assertAlmostEqual(val("riftmaker_amp",eligible_seconds=10),.08)
        self.assertAlmostEqual(val("bloodmail_bonus_ad",bonus_health=1000),25)
        self.assertIsNone(val("bloodmail_retribution_cap",health_ratio=.3,eligible_ad=200))
        self.assertEqual(val("statikk_bounce_limit",level=13),6)
        self.assertEqual(val("heartsteel_6_0_damage",max_health=2000),210)
        self.assertEqual(val("thornmail_7_0_thorns",bonus_armor=100,bonus_health=1000),46)
        self.assertEqual(val("thornmail_7_2_health_term",bonus_health=1000),10)
        self.assertEqual(val("maw_7_0_shield",post_damage_health_ratio=.34,magic_damage=True,level_shield=300),300)
        self.assertEqual(val("maw_7_0_shield",post_damage_health_ratio=.35,magic_damage=True,level_shield=300),0)
        self.assertEqual(val("bami_4_1_burn",level_damage=15,eligible_ticks=3),45)
        with self.assertRaises(ValueError):
            val("statikk_bounce_limit",level=16)
        with self.assertRaises(ValueError):
            val("serpent_4_4_shield_bounds",shield_before=100,ranged=True,published_reduction_ratio=.6)
        self.assertEqual(it(c,"on_hit_components_7_3",bonus_ap=200,eligible_on_hit_count=2)["result"]["combined_if_all_eligible"],250)
        self.assertIsNone(it(c,"wounds_comparison_4_4",eligible_heal=100)["result"]["combined"])
        self.assertIsNone(it(c,"shield_suppression_comparison_4_4",shield_before=100,ranged=False,area=True,serpent_reduction=.5,oceanid_reduction=.4)["result"]["combined"])
        out=it(c,"knight_redirect_partition_7_0d",eligible_damage_basis=1000)
        self.assertEqual(out["result"]["redirected_component"],120)
        self.assertEqual(out["result"]["remaining_component"],880)
        self.assertIsNone(out["result"]["owner_post_mitigation_damage"])
        self.assertFalse(out["current_interaction_admitted"])

    def test_nine_gaps_and_delta_projection(self):
        from tools.item_rift_scope import equipment_effect_gap_review, patch_delta_candidates
        gap=equipment_effect_gap_review(self.demand)
        self.assertEqual(len(gap["rows"]),9)
        self.assertEqual(len({r["entity_id"] for r in gap["rows"]}),9)
        self.assertTrue(all(r["source_locators"] and r["current_shop_legal"] is None and not r["current_admission"] for r in gap["rows"]))
        p=patch_delta_candidates(self.rows,self.demand)
        r=self.demand["item_rift_scope_followup"]["quantitative_rule_expansion"]["gap_resolution"]["delta_fields"]
        self.assertEqual(len(p["rows"]),r["groups"])
        self.assertEqual(sum(len(x["delta_history"]) for x in p["rows"]),r["records"])
        self.assertEqual(sum(x["status"]=="direct_target_patch_delta" for x in p["rows"]),3)
        by={(x["entity_id"],x["field"]):x for x in p["rows"]}
        b=by[("item:blade-of-the-ruined-king","effect.target_current_health_ratio_melee")]
        self.assertEqual(b["announced_value"],.09)
        self.assertEqual(b["baseline_link"],"discontinuity")
        self.assertEqual(by[("item:yun-tal-wildarrows","effect.attack_speed_granted")]["announced_value"],.35)
        self.assertEqual(by[("item:yun-tal-wildarrows","stats.attack_speed_bonus")]["announced_value"],.35)
        self.assertEqual(by[("item:diadem-of-songs","effect.harmony_mana_ratio")]["announced_value"],.0025)
        self.assertTrue(all(x["canonical_value"] is None and x["current_shop_legal"] is None for x in p["rows"]))
        self.assertFalse(p["runtime_activation_allowed"])
        with self.assertRaises(ValueError):
            patch_delta_candidates(self.rows,self.demand,"7.4")
        self.assertTrue(all(x["source_patch"]=="7.3a" for x in patch_delta_candidates(self.rows,self.demand,"7.3a")["rows"]))

    def test_new_source_arithmetic(self):
        from tools.item_rift_scope import rule_quantitative_catalog, evaluate_rule_combat_reference as ev
        c=rule_quantitative_catalog(self.rows,self.demand,self.catalog)
        def val(k,**x): return ev(c,k,**x)["result"]
        self.assertEqual(val("lost_chapter_enlighten",max_mana=1500),300)
        self.assertEqual(val("edge_night_annul",shield_ready=True,eligible_enemy_ability=True),1)
        self.assertEqual(val("edge_night_annul",shield_ready=False,eligible_enemy_ability=True),0)
        self.assertEqual(val("divine_3_1_damage",base_ad=100,target_max_health=3000,ranged=False,monster=True),225)
        self.assertEqual(val("divine_3_1_damage",base_ad=100,target_max_health=1000,ranged=True,monster=False),125)
        self.assertAlmostEqual(val("divine_3_1_heal",base_ad=100,target_max_health=3000,ranged=True),90)
        self.assertEqual(val("stormsurge_7_2_damage",ability_power=300),155)
        self.assertEqual(val("winter_approach_awe",max_mana=2000),300)
        self.assertEqual(val("winter_approach_charge",eligible_triggers=60),700)
        self.assertEqual(val("shieldbow_7_3_lifeline",post_damage_health_ratio=.34,level_shield=400,ranged=False,lifeline_ready=True),400)
        with self.assertRaises(ValueError):
            val("shieldbow_7_3_lifeline",post_damage_health_ratio=.34,level_shield=700,ranged=False,lifeline_ready=True)

    def test_event_contract_and_conditional_order(self):
        from tools.item_rift_scope import rule_quantitative_catalog, documented_event_contract as event, conditional_combat_order_reference as it
        c=rule_quantitative_catalog(self.rows,self.demand,self.catalog)
        d=self.demand
        self.assertEqual(event(d,"7.3","item:runaan-s-hurricane","secondary_target")["relation"],"applies_on_hit")
        self.assertIsNone(event(d,"7.3","item:kraken-slayer","additional_on_hit")["relation"])
        with self.assertRaises(ValueError):
            event(d,"7.3h","item:runaan-s-hurricane","secondary_target")
        out=it(c,d,"secondary_on_hit_7_3",secondary_targets=2,per_eligible_on_hit=40,item="item:runaan-s-hurricane")
        self.assertEqual(out["result"]["conditional_secondary_raw_on_hit"],80)
        self.assertIsNone(out["result"]["additional_basic_attack_count"])
        with self.assertRaises(ValueError):
            it(c,d,"secondary_on_hit_7_3",secondary_targets=3,per_eligible_on_hit=40,item="item:runaan-s-hurricane")
        out=it(c,d,"defy_remaining_damage_7_3",bonus_ad=100,remaining_deferred_damage=120,qualified_death=True)
        self.assertEqual(out["result"],{"deferred_damage_cleared":120,"remaining_deferred_damage":0,"raw_heal_over_two_seconds":90})
        out=it(c,d,"essence_spellblade_window_7_3",seconds_since_cast=10,cooldown_ready=True,next_basic_attack=True,base_ad=100,crit_scaled_damage=40)
        self.assertIsNone(out["result"]["eligible_candidate"])
        out=it(c,d,"helia_consumption_7_3",existing_storage=50,eligible_pre_mitigation_damage=300,level_cap=200,heal_or_shield_other_ally=True)
        self.assertEqual(out["result"]["raw_heal"],140)
        self.assertEqual(out["result"]["stored_after_event"],0)
        self.assertIsNone(out["result"]["harmonic_chain_recursion"])
        self.assertFalse(out["current_interaction_admitted"])

    def test_delta_component_arithmetic_and_scope(self):
        from copy import deepcopy
        from tools.item_rift_scope import patch_delta_candidates, evaluate_delta_reference as ev, DELTA_ARITHMETIC_REFERENCES
        p=patch_delta_candidates(self.rows,self.demand,"7.3h")
        cases=[
            ("bork_melee_delta",{"target_current_health":2000},180,"7.3h"),
            ("lich_bane_ap_term_delta",{"ability_power":200},100,"7.3f"),
            ("luden_first_projectile_delta",{"ability_power":200},98,"7.3f"),
            ("luden_subsequent_projectile_delta",{"ability_power":200},25.3,"7.3f"),
            ("rocketbelt_active_delta",{"ability_power":200},140,"7.3f"),
            ("rod_mana_refund_delta",{"eligible_mana_spent":100},20,"7.3f"),
            ("rod_health_stack_delta",{"eligible_stacks":3},60,"7.3f"),
            ("rod_mana_stack_delta",{"eligible_stacks":3},120,"7.3f"),
            ("berserker_on_hit_heal_delta",{"eligible_hits":3},15,"7.3g"),
            ("gunmetal_on_hit_heal_delta",{"eligible_hits":3},15,"7.3g"),
            ("shieldbow_melee_range_delta",{"level_shield":380},380,"7.3g"),
            ("shieldbow_ranged_range_delta",{"level_shield":550},550,"7.3g"),
            ("stormrazor_bolt_delta",{"eligible_procs":2},200,"7.3d"),
        ]
        self.assertEqual(set(DELTA_ARITHMETIC_REFERENCES),{c[0] for c in cases})
        for key,inputs,expected,patch in cases:
            with self.subTest(key=key):
                out=ev(p,key,**inputs)
                self.assertAlmostEqual(out["result"],expected)
                self.assertEqual(out["source_patch"],patch)
                self.assertEqual(out["status"],"direct_target_patch_delta" if patch=="7.3h" else "older_publisher_delta_candidate")
                self.assertIsNone(out["canonical_value"])
                self.assertIsNone(out["current_complete_formula"])
                self.assertFalse(out["runtime_activation_allowed"])
        self.assertEqual(ev(p,"bork_melee_delta",target_current_health=2000)["baseline_link"],"discontinuity")
        with self.assertRaises(ValueError):
            ev(patch_delta_candidates(self.rows,self.demand,"7.3g"),"bork_melee_delta",target_current_health=2000)
        with self.assertRaises(ValueError):
            ev(p,"shieldbow_melee_range_delta",level_shield=701)
        with self.assertRaises(ValueError):
            ev(p,"rod_health_stack_delta",eligible_stacks=1.5)
        with self.assertRaises(ValueError):
            ev(p,"bork_melee_delta",target_current_health=-100)
        for mutate in ("map","value","admission"):
            bad=deepcopy(p)
            row=next(r for r in bad["rows"] if r["entity_id"]=="item:blade-of-the-ruined-king" and r["field"]=="effect.target_current_health_ratio_melee")
            if mutate=="map": bad["map"]="howling_abyss"
            elif mutate=="value": row["announced_value"]=.1
            else: row["canonical_value"]=.09
            with self.assertRaises(ValueError):
                ev(bad,"bork_melee_delta",target_current_health=2000)
