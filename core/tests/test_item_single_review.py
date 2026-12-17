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
        self.assertEqual(sum(r["historical_recipe"] is not None for r in self.by.values()), 90)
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

    def test_depth_publisher_recipes_and_boundaries(self):
        from tools.item_rift_scope import single_item_field_review
        self.assertEqual(self.by["item:riftmaker"]["historical_recipe"]["source_patch"],"7.2")
        self.assertEqual(self.by["item:riftmaker"]["historical_recipe"]["total_gold"],3100)
        self.assertEqual(self.by["item:manamune"]["historical_recipe"]["total_gold"],2900)
        self.assertEqual(self.by["item:knight-s-vow"]["historical_recipe"]["total_gold"],2450)
        self.assertFalse(self.by["item:fimbulwinter"]["strict_identity"])
        self.assertFalse(self.by["item:mejai-s-soulstealer"]["strict_identity"])
        self.assertEqual(len(self.by["item:mejai-s-soulstealer"]["publisher_depth"]),2)
        self.assertEqual(len(self.by["item:fated-ashes"]["depth_conflicts"]),1)
        result=single_item_field_review(self.result)
        self.assertEqual(result["catalog_candidates"],177)
        self.assertEqual(result["complete_current_items"],0)
        self.assertEqual(len(result["counts"]),9)
        self.assertTrue(all(sum(v.values())==177 for v in result["counts"].values()))
        self.assertTrue(all(not r["complete"] for r in result["rows"]))

    def test_depth_arithmetic(self):
        from tools.item_rift_scope import evaluate_single_item_depth_reference as ev, SINGLE_ITEM_DEPTH_REFERENCES
        cases=[
            ("fimbulwinter_shield_7_3",dict(max_mana=2000,multiple_enemy_champions=True,ranged=True,eligible=True),189),
            ("fimbulwinter_health_7_3",dict(max_mana=2000),300),
            ("fimbulwinter_refund_7_3",dict(mana_spent=100),15),
            ("mejai_kill_4_4",dict(stacks=28,ranged=True),30),
            ("mejai_assist_4_4",dict(stacks=0),2),
            ("mejai_death_4_4",dict(stacks=3),0),
            ("mejai_ap_4_4",dict(stacks=30),150),
            ("mejai_movement_4_4",dict(stacks=10),.1),
            ("riftmaker_amp_7_2",dict(eligible_completed_seconds=8),.08),
            ("riftmaker_ap_7_2",dict(bonus_health=1000),20),
            ("blackfire_tick_7_2",dict(ability_power=200,monster=True),44),
            ("blackfire_ap_ratio_7_2",dict(eligible_targets=3),.12),
            ("dusk_dawn_damage_7_3",dict(base_ad=100,ability_power=200,eligible_non_structure_hit=True),95),
            ("dusk_dawn_heal_7_3",dict(bonus_health=1000,ability_power=200,eligible_hit=True),50),
            ("phantom_dancer_movement_7_3",dict(stacks=8),.05),
            ("force_nature_mr_7_3",dict(stacks=4),70),
            ("phage_move_7_3",dict(ranged=True,eligible_hit=True),10),
            ("muramana_attack_7_3",dict(max_mana=2000),30),
            ("muramana_ability_7_3",dict(max_mana=2000,ranged=True),60),
            ("manamune_ad_7_3",dict(max_mana=2000),40),
            ("manamune_charge_7_3",dict(eligible_triggers=60),700),
            ("circlet_charge_7_3",dict(eligible_triggers=50),700),
            ("diadem_heal_7_3",dict(max_mana=2000,eligible=True),16),
            ("seraph_shield_term_7_2a",dict(max_mana=2000),320),
            ("relic_tribute_gold_7_0",dict(eligible_consumed_orbs=3),195),
            ("sickle_tribute_gold_7_0",dict(eligible_consumed_orbs=3),195),
            ("scythe_gold_7_3f",dict(eligible_completed_minutes=3),180),
            ("bulwark_gold_7_3f",dict(eligible_completed_minutes=3),180),
            ("rabadon_amp_7_2",dict(eligible_ap_basis=200),60),
        ]
        self.assertEqual({c[0] for c in cases},set(SINGLE_ITEM_DEPTH_REFERENCES))
        for key,inputs,expected in cases:
            with self.subTest(key=key):
                out=ev(self.review,set(self.by),key,**inputs)
                self.assertAlmostEqual(out["result"],expected)
                self.assertIsNone(out["current_complete_formula"])
                self.assertFalse(out["runtime_activation_allowed"])
        with self.assertRaises(ValueError):
            ev(self.review,set(self.by),"mejai_ap_4_4",stacks=31)
        bad=deepcopy(self.review)
        bad["depth_review"]["publisher_fields"][0]["map"]="howling_abyss"
        with self.assertRaises(ValueError):
            single_item_profiles(self.records,self.demand,bad)

    def test_boot_and_community_recipe_references(self):
        by={r["entity_id"]:r for r in single_item_profiles(self.records,self.demand,self.review)["rows"]}
        self.assertEqual(by["item:boots-of-mana"]["historical_recipe"]["total_gold"],1200)
        self.assertEqual(by["item:spellslinger-s-shoes"]["historical_recipe"]["total_gold"],2200)
        self.assertEqual(by["item:black-cleaver"]["community_recipe"]["total_gold"],3000)
        self.assertFalse(by["item:black-cleaver"]["community_recipe"]["current_admission"])
        bad=deepcopy(self.review)
        bad["depth_review"]["community_recipe_rows"][0]["total_gold"]+=1
        with self.assertRaises(ValueError):
            single_item_profiles(self.records,self.demand,bad)

    def test_residual_recipe_review(self):
        from pathlib import Path
        from tools.item_rift_scope import single_item_inherited_profiles
        root=Path(__file__).resolve().parents[2]/"laboratory"
        joined=single_item_inherited_profiles(self.result,root)
        self.assertEqual(sum(r["residual_recipe_reference"] is not None for r in joined["rows"]),20)
        counts=joined["field_review"]["counts"]["recipe_or_upgrade"]
        self.assertEqual(counts["automatic_upgrade_reference"],6)
        self.assertEqual(counts["direct_purchase_reference"],13)
        self.assertEqual(counts["component_recipe_reference"],1)
        self.assertEqual(counts.get("missing_or_not_applicable_unresolved",0),0)
        mejai=self.by["item:mejai-s-soulstealer"]["residual_recipe_reference"]
        self.assertEqual(mejai["combine_gold_derived"],1300)
        self.assertFalse(self.by["item:mejai-s-soulstealer"]["strict_identity"])
        self.assertEqual(self.by["item:fimbulwinter"]["residual_recipe_reference"]["parent_entity_id"],"item:winter-s-approach")
        bad=deepcopy(self.review)
        bad["depth_review"]["residual_recipe_review"]["rows"][0]["map"]="howling_abyss"
        with self.assertRaises(ValueError):
            single_item_profiles(self.records,self.demand,bad)

    def test_depth_parameter_followup_and_patch_separation(self):
        def values(entity, patch):
            return next(v["parameters"] for v in self.by["item:"+entity]["publisher_depth"] if v["source_patch"]==patch)
        self.assertEqual(values("yun-tal-wildarrows","7.3a")["flurry_attack_speed"],.35)
        self.assertEqual(values("yun-tal-wildarrows","7.3b")["price"],3000)
        self.assertEqual(values("fiendhunter-bolts","7.3d")["opening_bonus_true_ratio"],.175)
        self.assertEqual(values("statikk-shiv","7.3b")["extra_energized_per_basic_attack"],7)
        self.assertEqual(values("nashor-s-tooth","7.3")["on_hit_bonus_ap_ratio"],.20)
        self.assertEqual(values("diadem-of-songs","7.3a")["harmony_max_mana_ratio"],.0025)
        self.assertNotIn("7.3g",{v["source_patch"] for v in self.by["item:diadem-of-songs"]["publisher_depth"]})
        self.assertEqual(values("blade-of-the-ruined-king","7.3h")["current_health_ratio_melee"],.09)
        self.assertEqual(len(self.by["item:verdant-barrier"]["depth_conflicts"]),1)
        self.assertTrue(all(v["current_admission"] is False for row in self.by.values() for v in row["publisher_depth"]))

    def test_integrated_item_depth_and_source_index(self):
        from pathlib import Path
        from tools.item_rift_scope import single_item_inherited_profiles, ITEM_INHERITED_STAT_FIELDS
        root=Path(__file__).resolve().parents[2]/"laboratory"
        joined=single_item_inherited_profiles(self.result,root)
        review=self.review["depth_review"]["integrated_depth_pass"]
        rows=review["reviewed_rows"]
        self.assertEqual(len(rows),97)
        self.assertEqual(len({r["entity_id"] for r in rows}),97)
        self.assertTrue(all(not r["current_admission"] for r in rows))
        self.assertEqual(len(ITEM_INHERITED_STAT_FIELDS),22)
        seen=set()
        for row in joined["rows"]:
            normalized=row["normalized_inherited_stat_pointers"]
            seen.update(x["raw_key"] for x in normalized)
            self.assertTrue(all("numeric_value" not in x["pointer"] and not x["current_admission"] for x in normalized))
            self.assertEqual(len(normalized),len({x["field"] for x in normalized}))
            groups=row["deduplicated_source_index"]
            self.assertEqual(len(groups),len({(x["source_id"],x["source_locator"],x["source_patch"]) for x in groups}))
        self.assertEqual(seen,set(ITEM_INHERITED_STAT_FIELDS))
        self.assertTrue(self.by["item:redemption"]["deduplicated_source_index"])
        self.assertTrue(any("publisher_depth" in x["references"] for x in self.by["item:redemption"]["deduplicated_source_index"]))
        vb=next(x for x in self.by["item:verdant-barrier"]["publisher_depth"] if x["source_patch"]=="7.2e")
        self.assertEqual(vb["parameters"]["annul_cooldown_seconds"],65)
        red=next(x for x in self.by["item:redemption"]["publisher_depth"] if x["source_patch"]=="7.2")
        self.assertTrue(red["parameters"]["usable_while_dead"])
        self.assertFalse(red["current_admission"])

    def test_residual_depth_pass_uses_exact_claims(self):
        data=self.review["depth_review"]["residual_depth_pass"]
        self.assertEqual(len(data["rows"]),45)
        self.assertEqual(sum(r["residual_depth_review"] is not None for r in self.by.values()),45)
        self.assertEqual(sum(r["residual_community_reference"] is not None for r in self.by.values()),3)
        shojin=next(x for x in self.by["item:spear-of-shojin"]["publisher_depth"] if x["source_patch"]=="7.0")
        self.assertTrue(shojin["parameters"]["dragon_awakening_removed"])
        self.assertEqual(shojin["parameters"]["stack_cap"],4)
        self.assertEqual(self.by["item:rod-of-ages"]["residual_community_reference"]["parameters"]["veteran_stack_cap"],10)
        self.assertEqual(self.by["item:warmog-s-armor"]["residual_community_reference"]["parameters"]["no_damage_seconds"],5)
        self.assertNotIn("7.3g",{x["source_patch"] for x in self.by["item:warmog-s-armor"]["publisher_depth"]})
        merc=next(x for x in self.by["item:mercurial-scimitar"]["publisher_depth"] if x["source_patch"]=="7.3")
        self.assertEqual(merc["parameters"]["lifesteal_ratio"],.12)
        for mutation in ("reference","mode","admission"):
            bad=deepcopy(self.review)
            residual=bad["depth_review"]["residual_depth_pass"]
            if mutation=="reference":
                residual["rows"][0]["strict_publisher_claim_ids"].append("invalid")
            elif mutation=="mode":
                residual["community_rows"][0]["map"]="howling_abyss"
            else:
                residual["rows"][0]["current_admission"]=True
            with self.assertRaises(ValueError):
                single_item_profiles(self.records,self.demand,bad)

    def test_source_lineage_resolutions_and_field_depth(self):
        from tools.item_rift_scope import single_item_field_review
        def values(entity, patch):
            return next(x["parameters"] for x in self.by["item:"+entity]["publisher_depth"] if x["source_patch"]==patch)
        for entity in ("relic-shield","spectral-sickle"):
            self.assertEqual(values(entity,"5.0")["quest_gold"],750)
            self.assertTrue(values(entity,"7.0")["full_orbs_minion_death_trigger"])
            conflict=next(x for x in self.by["item:"+entity]["depth_conflicts"] if x["field"]=="quest_gold")
            self.assertEqual(conflict["resolution"]["source_patch"],"5.0")
            self.assertFalse(conflict["resolution"]["current_admission"])
        self.assertEqual(values("heartsteel","5.0a")["charge_seconds"],2.5)
        self.assertEqual(values("serpent-s-fang","4.4")["shield_reduction_bonus_ad_coefficient"],.001)
        self.assertEqual(values("blackfire-torch","7.2")["mana"],500)
        self.assertTrue(values("death-s-dance","6.3")["typed_ad_ap_shield_absorption_bug_fixed"])
        self.assertTrue(values("redemption","7.0")["requires_ally_in_range"])
        self.assertTrue(values("redemption","7.2")["usable_while_dead"])
        by={r["entity_id"]:r["fields"] for r in single_item_field_review(self.result)["rows"]}
        self.assertEqual(by["item:heartsteel"]["timing_and_limits"],"partial_parameter_reference")
        self.assertEqual(by["item:divine-sunderer"]["exceptions_and_variants"],"partial_parameter_reference")
        self.assertEqual(by["item:blade-of-the-ruined-king"]["patch_continuity"],"conflict_or_discontinuity")

    def test_integrated_all_item_fields_and_normalization(self):
        from tools.item_rift_scope import single_item_field_review, single_item_stat_disagreements
        data=self.review["depth_review"]["integrated_field_pass"]
        self.assertEqual(len(data["rows"]),177)
        self.assertEqual({r["entity_id"] for r in data["rows"]},set(self.by))
        self.assertTrue(all(r["integrated_field_review"] for r in self.by.values()))
        for row in self.by.values():
            h=row["normalized_publisher_stat_history"]
            self.assertTrue(all(x["field"].startswith("stats.") and not x["current_admission"] for x in h))
            self.assertEqual(len(h),len({(x["field"],x["source_patch"],x["source_id"],x["source_locator"],x["state"],x["value"]) for x in h}))
        helia=self.by["item:echoes-of-helia"]
        self.assertEqual(helia["historical_stat_snapshots"][0]["source_patch"],"7.3")
        self.assertEqual(len(helia["historical_stat_snapshots"][0]["fields"]),4)
        merc=self.by["item:mercurial-scimitar"]["normalized_publisher_stat_history"]
        self.assertTrue(any(x["field"]=="stats.physical_vamp" and x["state"]=="removed" and x["source_patch"]=="7.3" for x in merc))
        self.assertTrue(any(x["field"]=="stats.lifesteal" and x["value"]==.12 for x in merc))
        self.assertEqual(self.by["item:iceborn-gauntlet"]["integrated_community_reference"]["parameters"]["field_seconds"],2)
        self.assertEqual(self.by["item:hollow-radiance"]["integrated_community_reference"]["parameters"]["immolate_minion_multiplier"],1.25)
        reviewed={r["entity_id"]:r["fields"] for r in single_item_field_review(self.result)["rows"]}
        self.assertEqual(reviewed["item:echoes-of-helia"]["complete_stat_set"],"historical_full_list_reference")
        for mutation in ("coverage","scope","claim"):
            bad=deepcopy(self.review)
            data=bad["depth_review"]["integrated_field_pass"]
            if mutation=="coverage": data["rows"].pop()
            elif mutation=="scope": data["community_rows"][0]["map"]="howling_abyss"
            else: data["rows"][0]["claim_ids"].append("unknown-claim")
            with self.assertRaises(ValueError):
                single_item_profiles(self.records,self.demand,bad)

    def test_same_patch_stat_disagreement(self):
        from tools.item_rift_scope import single_item_stat_disagreements
        def r(p,v,ref):
            return {"field":"stats.attack_damage","source_patch":p,"source_id":"riot_global",
                    "state":"reported_value","value":v,"references":[ref]}
        self.assertEqual(single_item_stat_disagreements([r("7.2",35,"old"),r("7.3",50,"new")]),[])
        self.assertEqual(single_item_stat_disagreements([r("7.3",50,"a"),r("7.3",50,"b")]),[])
        self.assertEqual(single_item_stat_disagreements([r("7.3",50,"a"),r("7.3",55,"b")])[0]["candidate_values"],[50,55])

    def test_source_snapshot_must_have_values_and_nine_dimension_evidence(self):
        from pathlib import Path
        from tools.item_rift_scope import single_item_inherited_profiles
        joined=single_item_inherited_profiles(self.result,Path(__file__).resolve().parents[2]/"laboratory")
        for row in joined["rows"]:
            self.assertEqual(len(row["source_field_evidence"]),9)
            self.assertTrue(all(not v["current_admission"] for v in row["source_field_evidence"].values()))
            for snapshot in row["historical_stat_snapshots"]:
                known={x["field"] for x in row["normalized_publisher_stat_history"] if
                       x["source_patch"]==snapshot["source_patch"] and x["source_locator"]==snapshot["source_locator"]
                       and x["state"]=="reported_value"}
                self.assertTrue(set(snapshot["fields"])<=known)
        self.assertEqual(sum(len(r["source_field_evidence"]) for r in joined["rows"]),1593)
        self.assertEqual(len(self.by["item:chempunk-chainsword"]["historical_stat_snapshots"][0]["fields"]),3)
        bad=deepcopy(self.review)
        bad["depth_review"]["integrated_field_pass"]["source_stat_snapshots"][0]["fields"].append("stats.armor")
        with self.assertRaises(ValueError):
            single_item_profiles(self.records,self.demand,bad)
        rv=self.by["item:radiant-virtue"]["depth_conflicts"]
        basis=next(x for x in rv if x["field"]=="effect.heal_basis")
        self.assertEqual(basis["resolution"]["heal_coefficient"]["value"],.025)

    def test_conflict_community_crosschecks_remain_scoped(self):
        by = {r["entity_id"]: r for r in self.result["rows"]}
        refs = [(r, c["community_crosscheck"]) for r in by.values()
                for c in r["depth_conflicts"] if c.get("community_crosscheck")]
        self.assertEqual(len(refs), 6)
        for row, ref in refs:
            self.assertFalse(ref["current_admission"])
            self.assertTrue(any(x["source_locator"] == ref["source_locator"]
                                and x["source_patch"] == ref["source_patch"]
                                for x in row["deduplicated_source_index"]))
            self.assertTrue(any(x.get("source_locator") == ref["source_locator"]
                                for x in row["source_field_evidence"]["patch_continuity"]["references"]))
            self.assertIsNone(row["current_complete_formula"])
        rod = next(ref for row, ref in refs if row["entity_id"] == "item:rod-of-ages")
        self.assertEqual(rod["parameters"]["veteran_stack_cap"], 10)
        for mutation, value in (("source_patch", "7.3"), ("map", "howling_abyss"),
                                ("current_admission", True)):
            bad = deepcopy(self.review)
            c = next(x for x in bad["depth_review"]["source_conflicts"] if x.get("community_crosscheck"))
            c["community_crosscheck"][mutation] = value
            with self.assertRaises(ValueError):
                single_item_profiles(self.records, self.demand, bad)

    def test_bounded_static_closure_and_acquisition_references(self):
        from tools.item_rift_scope import apply_single_item_static_closure
        receipt = load("knowledge/item_single_static_closure.json")
        result = apply_single_item_static_closure(self.result, self.review, receipt)
        self.assertEqual(len(result["rows"]), 177)
        self.assertFalse(result["bounded_static_review_closed"])
        self.assertFalse(result["all_source_fields_closed"])
        self.assertEqual(sum(len(r["static_conflict_dispositions"]) for r in result["rows"]), 23)
        self.assertTrue(all(r["current_complete_formula"] is None and r["current_shop_legal"] is None for r in result["rows"]))
        refs = {r["entity_id"]:r["final_community_reference"] for r in result["rows"] if r["final_community_reference"]}
        self.assertEqual(len(refs), 83)
        self.assertEqual(refs["item:edge-of-night"]["effect"]["cooldown_seconds"], 35)
        self.assertEqual(refs["item:serrated-dirk"]["stats"]["flat_armor_penetration"], 8)
        self.assertEqual(refs["item:oblivion-orb"]["stats"]["health"], 125)
        for mutation in ("admission", "coverage", "conflict", "scope", "recipe"):
            bad = deepcopy(receipt)
            if mutation == "admission": bad["current_admission"] = True
            elif mutation == "coverage": next(iter(bad["candidate_groups"].values())).pop()
            elif mutation == "conflict": bad["conflict_dispositions"].pop()
            elif mutation == "scope": bad["map"] = "howling_abyss"
            else: bad["additional_references"][0]["combine_gold"] += 1
            with self.assertRaises(ValueError):
                apply_single_item_static_closure(self.result, self.review, bad)

    def test_reopened_item_depth_source_specific_profiles(self):
        from tools.item_rift_scope import apply_single_item_static_closure, single_item_field_review
        receipt = load("knowledge/item_single_static_closure.json")
        joined = apply_single_item_static_closure(self.result, self.review, receipt)
        by = {r["entity_id"]: r for r in joined["rows"]}
        for entity in ("warmog-s-armor", "sundered-sky", "spear-of-shojin"):
            row = by["item:" + entity]
            ref = row["final_community_reference"]
            self.assertEqual(ref["source_patch"], "7.3g")
            self.assertFalse(ref["current_admission"])
            self.assertTrue(ref["remaining_source_questions"])
            self.assertEqual(ref["price"], sum(x["gold"] for x in ref["components"]) + ref["combine_gold"])
            self.assertTrue(any(x["source_locator"] == ref["source_locator"] and "final_community_reference" in x["references"]
                                for x in row["deduplicated_source_index"]))
            self.assertTrue(any(x.get("reference") == "final_community_reference"
                                for x in row["source_field_evidence"]["timing_and_limits"]["references"]))
        self.assertEqual(by["item:warmog-s-armor"]["final_community_reference"]["stats"]["health_regen_ratio"], 1)
        self.assertEqual(next(v["parameters"]["no_damage_seconds"] for v in by["item:warmog-s-armor"]["publisher_depth"]
                              if v["source_patch"] == "6.2h"), 5)
        self.assertEqual(by["item:sundered-sky"]["final_community_reference"]["effect"]["heal_base_ad_ratio"], 1.25)
        self.assertEqual(by["item:spear-of-shojin"]["final_community_reference"]["effect"]["per_cast_lockout_seconds"], 1)
        self.assertFalse(joined["bounded_static_review_closed"])
        self.assertFalse(joined["all_source_fields_closed"])
        self.assertEqual(len(single_item_field_review(joined)["rows"]), 177)
        bad = deepcopy(receipt)
        bad.pop("reopened")
        with self.assertRaises(ValueError):
            apply_single_item_static_closure(self.result, self.review, bad)

    def test_defensive_item_depth_and_temporary_stats(self):
        from tools.item_rift_scope import apply_single_item_static_closure
        joined = apply_single_item_static_closure(self.result, self.review, load("knowledge/item_single_static_closure.json"))
        by = {r["entity_id"]: r for r in joined["rows"]}
        for n in ("heartsteel", "sterak-s-gage", "mantle-of-the-twelfth-hour", "death-s-dance", "dawnshroud"):
            row = by["item:" + n]
            self.assertFalse(row["final_community_reference"]["current_admission"])
            self.assertTrue(row["final_community_reference"]["remaining_source_questions"])
            self.assertIsNone(row["current_complete_formula"])
        for n in ("amaranth-s-twinguard", "mantle-of-the-twelfth-hour"):
            row = by["item:" + n]
            patch = next(x for x in row["publisher_depth"] if x["source_patch"] == "7.3")
            self.assertEqual(patch["parameters"]["temporary_tenacity_ratio"], .2)
            self.assertNotIn("tenacity_ratio", patch["parameters"])
            self.assertFalse(any(x["field"] == "stats.tenacity" and x["source_patch"] == "7.3" and
                                 "publisher_depth:tenacity_ratio" in x["references"] for x in row["normalized_publisher_stat_history"]))
        mantle = by["item:mantle-of-the-twelfth-hour"]
        self.assertEqual(mantle["final_community_reference"]["effect"]["cooldown_seconds"], 70)
        self.assertEqual(next(x["parameters"]["cooldown_seconds"] for x in mantle["publisher_depth"] if x["source_patch"] == "7.2"), 75)
        self.assertTrue(any(c["field"] == "effect.heal_health_basis" for c in mantle["depth_conflicts"]))
        self.assertEqual(by["item:death-s-dance"]["final_community_reference"]["price"], 3300)
        self.assertEqual(by["item:heartsteel"]["final_community_reference"]["effect"]["own_max_health_damage_ratio"], .035)

    def test_wave7_no_recipe_reference_validation(self):
        from tools.item_rift_scope import apply_single_item_static_closure
        receipt = load("knowledge/item_single_static_closure.json")
        joined = apply_single_item_static_closure(self.result, self.review, receipt)
        ref = next(r["final_community_reference"] for r in joined["rows"] if r["entity_id"] == "item:forbidden-idol")
        self.assertEqual(ref["recipe_kind"], "no_recipe")
        self.assertEqual(ref["components"], [])
        self.assertEqual(ref["combine_gold"], 0)
        bad = deepcopy(receipt)
        next(r for r in bad["additional_references"] if r["entity_id"] == "item:forbidden-idol")["combine_gold"] = 700
        with self.assertRaises(ValueError):
            apply_single_item_static_closure(self.result, self.review, bad)
