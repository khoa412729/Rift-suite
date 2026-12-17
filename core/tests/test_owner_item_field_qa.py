import unittest
from pathlib import Path
from tools.owner_item_field_qa import current, summarize, stat_route, INVENTORY, YI

class OwnerItemFieldQATests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.result = current()
        cls.summary = summarize(cls.result)
        cls.rows = {(r["folder"],r["entity_id"],r["pointer"]):r for r in cls.result["rows"]}

    def test_field_conservation(self):
        self.assertEqual(len(self.rows),len(self.result["rows"]))
        self.assertEqual(len(self.rows),1525)
        by = self.summary["by_folder"]
        self.assertEqual([by[str(i)]["fields"] for i in (1,2,3)],[132,407,986])
        self.assertEqual([by[str(i)]["effect_fields"] for i in (2,3)],[184,616])
        for folder,traced in ((2,45),(3,278)):
            effects = [r for r in self.result["rows"] if r["folder"] == folder and "review_state" in r]
            self.assertEqual(sum(bool(r["exact_trace_refs"]) for r in effects),traced)
            self.assertEqual(sum(by[str(folder)]["untraced_effect_review_states"].values()),len(effects)-traced)
        self.assertTrue(all(not r["current_admission"] and r["actual_result"] is None and not r["owner_value_runtime_consumption_established"] for r in self.result["rows"]))

    def test_unit_aware_comparison(self):
        by = self.summary["by_folder"]
        self.assertEqual(by["2"]["historical_comparison"],{"agree":218,"differ":2,"unmatched":3})
        self.assertEqual(by["3"]["historical_comparison"],{"agree":362,"unmatched":8})
        differ = {(r["entity_id"],r["pointer"],r["owner_value"],r["historical_comparison"]["historical_value"])
                  for r in self.result["rows"] if r.get("historical_comparison",{}).get("state") == "differ"}
        self.assertEqual(differ,{("item:fated-ashes","price_gold",800,900),("item:fated-ashes","stats.ability_power",30,40)})
        self.assertEqual(self.rows[3,"item:infinity-orb","stats.magic_penetration_flat"]["historical_comparison"]["state"],"unmatched")

    def test_roles_and_nested_navigation(self):
        self.assertEqual(self.rows[2,"item:crimson-lucidity","effect.noxus_move_speed.trigger"]["exact_trace_refs"],[16])
        self.assertEqual(self.rows[2,"item:bramble-vest","effect.retaliation_magic_damage.base"]["owner_value"],4)
        self.assertEqual(self.rows[3,"item:runaan-s-hurricane","effect.purchase_restriction"]["semantic_role"],"source_limit")
        self.assertEqual(self.rows[3,"item:manamune","effect.transforms_to"]["semantic_role"],"acquisition_or_transformation")
        self.assertEqual(self.rows[3,"item:void-staff","effect.absence_not_inferred"]["semantic_role"],"observation_metadata")
        self.assertEqual(self.rows[2,"item:redemption","effect.heal_range"]["semantic_role"],"numeric_endpoint_or_series")
        self.assertEqual(self.rows[3,"item:diadem-of-songs","effect.heal_range"]["semantic_role"],"spatial_targeting")
        self.assertEqual(stat_route("health_regen_fraction")["static_destination"],"no_established_inherited_stat_mapping")
        self.assertEqual(stat_route("move_speed_fraction")["static_destination"],"extra_stat_not_named_movement_model")
        self.assertEqual(stat_route("mana_regen_fraction")["static_destination"],"named_special_consumer")
        self.assertFalse(stat_route("attack_damage")["yi_optimizer_pool_eligibility_established"])
        with self.assertRaises(ValueError):
            stat_route("unreviewed_new_stat")

    def test_stat_anchors(self):
        root = Path(__file__).resolve().parents[2]
        inventory = (root/"laboratory/dev/combat_inventory.js").read_text(encoding="utf-8")
        yi = (root/"yi-lab/yilab/build_optimizer.py").read_text(encoding="utf-8")
        import re
        self.assertEqual(set(re.findall(r"'([^']+)'",re.search(r"const INVENTORY_STAT_KEYS=\[([^\]]+)\]",inventory).group(1))),INVENTORY)
        self.assertEqual(set(re.findall(r'"([^"]+)"',re.search(r"MODELED_STATS = \{([^}]+)\}",yi).group(1))),YI)
        cache = {}
        for r in self.result["rows"]:
            route = r.get("static_stat_route")
            if route and route["anchor"]:
                path,anchor = route["anchor"]
                if path not in cache:
                    cache[path] = (root/path).read_text(encoding="utf-8")
                self.assertIn(anchor,cache[path])
        print("OWNER_ITEM_FIELD_QA",self.summary)


    def test_existing_documentary_and_multi_field_links(self):
        from tools.check_research_batch import load
        rows = self.rows
        self.assertTrue(rows[3,"item:rod-of-ages","effect.stack_interval_s"]["documentary_refs"])
        self.assertTrue(rows[3,"item:diadem-of-songs","effect.heal_target"]["multi_field_refs"])
        self.assertTrue(rows[3,"item:zeke-s-convergence","effect.delayed_start"]["multi_field_refs"])
        self.assertTrue(rows[2,"item:locket-of-the-iron-solari","effect.repeat_window_seconds"]["multi_field_refs"])
        self.assertEqual(rows[3,"item:void-staff","effect.absence_not_inferred"]["review_state"],"metadata_only")
        doc = load("knowledge/item_spell_rune_resolution.json")["multi_component_temporal_review"]
        follow = doc["owner_capture_followup"]
        self.assertEqual({r["chain_id"] for r in follow["rows"]},{r["id"] for r in doc["chains"]})
        self.assertEqual(len(follow["rows"]),10)
        self.assertEqual(sum(bool(r["owner_refs"]) for r in follow["rows"]),8)
        self.assertTrue(all(r["selected_global_order"] is None and r["actual_result"] is None and not r["current_admission"] for r in follow["rows"]))
        self.assertFalse(follow["runtime_activation_allowed"] or follow["release_admitted"])
        self.assertEqual(self.summary["by_folder"]["3"]["untraced_effect_review_states"].get("documentary_field_only",0),0)


    def test_isolated_formula_exact_field_routes_not_runtime_usage(self):
        rows = self.rows
        for pointer in ("effect.melee_fraction", "effect.basic_attack_on_hit_physical_current_hp_fraction",
                        "effect.min_damage", "effect.monster_cap"):
            self.assertEqual(rows[3,"item:blade-of-the-ruined-king",pointer]["isolated_formula_refs"],
                             ["item:blade-of-the-ruined-king"])
        for pointer in ("effect.monster_damage_multiplier", "effect.minion_damage_multiplier_range"):
            self.assertEqual(rows[3,"item:sunfire-aegis",pointer]["isolated_formula_refs"], ["item:sunfire-aegis"])
        self.assertEqual(rows[3,"item:dusk-and-dawn","effect.extra_application_delay"]["isolated_formula_refs"], [])
        self.assertEqual(rows[3,"item:diadem-of-songs","effect.heal_max_mana_fraction"]["isolated_formula_refs"],
                         ["item:diadem-of-songs"])
        self.assertFalse(rows[3,"item:diadem-of-songs","effect.heal_max_mana_fraction"]["owner_value_runtime_consumption_established"])
        self.assertGreater(self.summary["by_folder"]["3"]["isolated_formula_fields_without_static_trace"], 0)
        self.assertGreater(self.summary["reference_probe_cases"], 42)


    def test_unified_catalog_and_duplicate_sources(self):
        c = self.summary["unified_catalog"]
        self.assertEqual(c["identities"],177)
        self.assertEqual(c["historical_members"],175)
        self.assertEqual(c["receipt_identity_counts"],{"1":15,"2":69,"3":95})
        self.assertEqual(set(c["shared_identities"]),{"item:boots-of-speed","item:blade-of-the-ruined-king"})
        self.assertEqual(c["duplicate_field_states"],{"agree":13})
        self.assertEqual(c["unique_owner_pool_routes"],574)
        self.assertEqual((c["entities_with_first_formula"],c["entities_with_items2_rule"],c["entities_with_items3_formula"]),(6,43,94))
        catalog = {r["entity_id"]:r for r in self.result["catalog"]}
        self.assertEqual(set(catalog),{r["entity_id"] for r in self.result["rows"]})
        self.assertEqual({e for e,r in catalog.items() if not r["historical_catalog_member"]},
                         {"item:mejai-s-soulstealer","item:fimbulwinter"})
        self.assertTrue(catalog["item:blade-of-the-ruined-king"]["first_formula_refs"])
        self.assertTrue(catalog["item:blade-of-the-ruined-king"]["items3_formula_refs"])
        self.assertTrue(all(not r["current_admission"] and r["actual_result"] is None for r in catalog.values()))
        self.assertTrue(all(v>0 for v in c["direct_rule_identities"].values()))

    def test_cross_tier_mechanic_boundaries(self):
        # Use only extracted fields and existing arithmetic. These are isolated
        # per-effect results, not simultaneous equipment legality or event order.
        def v(folder,name,pointer):
            return self.rows[folder,"item:"+name,pointer]["owner_value"]
        def first(name,raw):
            matches=[r for r in self.result["rows"] if r["folder"]==1 and r["entity_id"]=="item:"+name
                     and raw in r["source_raw_fields"]]
            self.assertEqual(len(matches),1)
            return matches[0]["owner_value"]
        # Same Tear cap, different gains and explicitly separate transformed forms.
        cap=first("tear-of-the-goddess","mana_charge_cap")
        self.assertEqual(cap,700)
        self.assertEqual(first("tear-of-the-goddess","mana_charge_gain"),5)
        self.assertEqual(first("tear-of-the-goddess","activation_limit"),3)
        for name,gain in (("manamune","mana_per_trigger"),("archangel-s-staff","mana_per_spend"),
                          ("winter-s-approach","mana_per_trigger"),("whispering-circlet","mana_per_spend")):
            self.assertEqual(v(3,name,"effect.charge_cap"),cap)
            self.assertEqual(v(3,name,"effect."+gain),14)
            self.assertEqual(v(3,name,"effect.max_triggers"),3)
            self.assertEqual(v(3,name,"effect.window_s"),first("tear-of-the-goddess","activation_window_seconds"))
            self.assertTrue(v(3,name,"effect.transforms_to"))
        # Source class and target gates remain separate; never add wound ratios.
        for folder,names,expected in ((2,("executioner-s-calling","oblivion-orb","bramble-vest"),60),
                                      (3,("chempunk-chainsword","morellonomicon","mortal-reminder","thornmail"),50)):
            for name in names:
                self.assertAlmostEqual(100*(1-v(folder,name,"effect.grievous_wounds_fraction")),expected)
        # Base AD spellblade is not total AD, and the structure reduction is unknown.
        self.assertEqual(100*v(2,"sheen","effect.bonus_physical_damage_base_ad_ratio"),100)
        self.assertEqual(100*v(3,"lich-bane","effect.bonus_magic_base_ad_fraction")+100*v(3,"lich-bane","effect.bonus_magic_ap_fraction"),125)
        self.assertEqual(100*v(3,"iceborn-gauntlet","effect.aoe_physical_base_ad_fraction")+100*v(3,"iceborn-gauntlet","effect.aoe_physical_bonus_armor_fraction"),125)
        self.assertTrue(v(2,"sheen","effect.structure_damage_reduced"))
        # Attack-triggered CD recovery is not spell CD or item active CD.
        self.assertAlmostEqual(10*(1-v(3,"navori-quickblades","effect.remaining_basic_ability_cooldown_reduction_fraction")),8.5)
        self.assertAlmostEqual(100*(1-v(2,"ionian-boots-of-lucidity","effect.summoner_spell_cooldown_reduction_fraction")),85)
        # Recipient shield amp, repeat reduction and wound mitigation are not one stack.
        self.assertAlmostEqual(100*(1+v(3,"warmog-s-armor","effect.self_heal_shield_increase_fraction")),130)
        self.assertAlmostEqual(100*(1-v(2,"locket-of-the-iron-solari","effect.repeated_other_locket_shield_reduction_fraction")),50)
        # Distinguish stasis, cleanse, and next-ability denial.
        self.assertEqual(v(2,"zhonya-s-hourglass","effect.duration_seconds"),2.5)
        self.assertEqual(v(3,"guardian-angel","effect.stasis_s"),4)
        self.assertEqual(v(2,"quicksilver-sash","effect.immunity_seconds"),.25)
        self.assertEqual(v(3,"edge-of-night","effect.spell_shield_blocks"),"next enemy ability")
        self.assertEqual(v(3,"banshee-s-veil","effect.spell_shield_blocks"),"next enemy ability")
        # Same source class, distinct ramp caps; no combined amplifier assumption.
        self.assertAlmostEqual(v(2,"haunting-guise","effect.damage_amp_cap_fraction"),.06)
        self.assertAlmostEqual(v(3,"liandry-s-torment","effect.damage_increase_cap_fraction"),.06)
        self.assertAlmostEqual(v(3,"riftmaker","effect.damage_increase_cap_fraction"),.08)

    def test_three_folder_field_read_measurement(self):
        rows = self.rows
        by = self.summary["by_folder"]
        self.assertEqual(by["1"]["effect_fields"],98)
        self.assertEqual(self.summary["first_formula_probe_cases"],42)
        self.assertEqual(len(self.result["first_formula_outputs"]),12)
        self.assertEqual(by["1"]["executed_formula_read_fields"],21)
        self.assertGreater(by["1"]["boundary_read_fields"],40)
        self.assertEqual(self.result["first_formula_outputs"]["bork_raw_on_hit_melee"],[15,15,15,15,180,100])
        self.assertEqual(self.result["first_formula_outputs"]["tear_mana_growth"],[0,5,700])
        self.assertEqual(rows[1,"item:tear-of-the-goddess","effect.mana_per_stack"]["first_executed_formula_refs"],["tear_mana_growth"])
        self.assertTrue(rows[1,"item:tear-of-the-goddess","effect.mana_per_stack"]["boundary_read"])
        self.assertTrue(rows[2,"item:bramble-vest","effect.retaliation_magic_damage.base"]["boundary_read"])
        self.assertTrue(rows[2,"item:crimson-lucidity","effect.noxus_move_speed.ranged_fraction"]["boundary_read"])
        self.assertTrue(rows[2,"item:galeforce","effect.limit"]["boundary_read"])
        self.assertFalse(rows[2,"item:galeforce","effect.limit"]["isolated_formula_refs"])
        self.assertGreater(by["2"]["boundary_read_fields"],100)
        self.assertEqual(by["2"]["executed_formula_read_fields"],0)
        self.assertGreater(by["3"]["executed_formula_read_fields"],298)
        self.assertGreater(by["3"]["field_read_or_static_trace"],405)
        for f in ("1","2","3"):
            self.assertEqual(by[f]["field_read_or_static_trace"]+by[f]["fields_without_read_or_static_trace"],by[f]["effect_fields"])
            self.assertEqual(sum(by[f]["residual_dispositions"].values()),by[f]["fields_without_read_or_static_trace"])
        self.assertTrue(all(not r["owner_value_runtime_consumption_established"] for r in self.result["rows"]))

    def test_all_items3_identities_reference_or_metadata_only(self):
        catalog = {r["entity_id"]:r for r in self.result["catalog"] if 3 in r["folders"]}
        self.assertEqual(len(catalog),95)
        self.assertEqual({e for e,r in catalog.items() if not r["items3_formula_refs"]},{"item:void-staff"})
        self.assertEqual(self.summary["by_folder"]["3"]["residual_dispositions"]["metadata_not_gameplay"],2)
        self.assertEqual(self.rows[3,"item:void-staff","effect.visible_passive_text"]["owner_value"],False)
        self.assertTrue(self.rows[3,"item:void-staff","effect.absence_not_inferred"]["owner_value"])
        self.assertFalse(self.rows[3,"item:void-staff","effect.absence_not_inferred"]["isolated_formula_refs"])

    def test_trigger_recipient_and_state_boundaries(self):
        rows = self.rows
        for entity,pointer in (("executioner-s-calling","effect.trigger"),
                               ("oblivion-orb","effect.trigger"),
                               ("crimson-lucidity","effect.noxus_move_speed.trigger"),
                               ("redemption","effect.active"),
                               ("hextech-rocketbelt","effect.additional_rocket_target")):
            row = rows[2,"item:"+entity,pointer]
            self.assertTrue(row["boundary_read"])
            self.assertFalse(row["owner_value_runtime_consumption_established"])
        self.assertEqual(self.summary["by_folder"]["1"]["field_read_or_static_trace"],98)
        self.assertEqual(self.summary["by_folder"]["3"]["field_read_or_static_trace"],577)
        self.assertEqual(self.summary["by_folder"]["3"]["executed_formula_read_fields"],425)
        self.assertGreater(self.summary["by_folder"]["2"]["field_read_or_static_trace"],150)
        self.assertEqual(self.summary["by_folder"]["3"]["residual_dispositions"]["source_limit_preserved"],37)
        self.assertEqual(self.summary["by_folder"]["3"]["residual_dispositions"]["metadata_not_gameplay"],2)

    def test_owner_confirmation_and_residual_closure(self):
        self.assertEqual(self.summary["owner_confirmed_no_passive"],["item:void-staff"])
        confirmation=self.result["owner_passive_confirmations"]["item:void-staff"]
        self.assertFalse(confirmation["passive_present"])
        self.assertFalse(confirmation["current_admission"] or confirmation["gameplay_verified"])
        for f in ("1","2","3"):
            self.assertEqual(self.summary["by_folder"][f]["residual_unlinked_fields"],[])
        for name,pointer in (("black-cleaver","effect.move_speed_toward_5_stack_champion_flat"),
                             ("hullbreaker","effect.nearby_allied_siege_super_minion_mr_range"),
                             ("fimbulwinter","effect.cooldown_s")):
            self.assertTrue(self.rows[3,"item:"+name,pointer]["boundary_read"])
        for name,pointer in (("duskblade-of-draktharr","effect.range_scaling_basis"),
                             ("mantle-of-the-twelfth-hour","effect.heal_hp_basis")):
            row=self.rows[3,"item:"+name,pointer]
            self.assertTrue(row["source_limited"])
            self.assertFalse(row["boundary_read"])
            self.assertFalse(row["isolated_formula_refs"])
        self.assertTrue(all(not r["owner_value_runtime_consumption_established"] for r in self.result["rows"]))


    def test_remaining_documentary_and_acquisition_routes(self):
        by=self.summary["by_folder"]
        self.assertEqual(by["1"]["fields_without_read_or_static_trace"],0)
        self.assertEqual(by["2"]["residual_dispositions"],{"source_limit_preserved":1})
        self.assertEqual(by["3"]["residual_dispositions"],{"source_limit_preserved":37,"metadata_not_gameplay":2})
        self.assertEqual(by["3"]["executed_formula_read_fields"],425)
        self.assertEqual(by["3"]["boundary_read_fields"],76)
        for name in ("manamune","whispering-circlet","archangel-s-staff","winter-s-approach"):
            self.assertTrue(self.rows[3,"item:"+name,"effect.transforms_to"]["boundary_read"])
        for name in ("muramana","diadem-of-songs","seraph-s-embrace","fimbulwinter"):
            self.assertTrue(self.rows[3,"item:"+name,"effect.form_of"]["boundary_read"])
        self.assertTrue(self.rows[3,"item:echoes-of-helia","effect.consume_all_shards"]["boundary_read"])
        self.assertTrue(self.rows[3,"item:ardent-censer","effect.trigger"]["boundary_read"])
        self.assertTrue(self.rows[3,"item:staff-of-flowing-water","effect.trigger"]["boundary_read"])
        self.assertFalse(self.rows[3,"item:runaan-s-hurricane","effect.purchase_restriction"]["boundary_read"])
        self.assertTrue(all(not r["current_admission"] and r["actual_result"] is None for r in self.result["rows"]))

    def test_final_exception_chain_field_crosswalk(self):
        from tools.check_research_batch import load
        multi = load("knowledge/item_spell_rune_resolution.json")
        count = 0
        for key, original, identity, expected in (
            ("multi_component_final_bounded_qa","exception_rows","exception_id",12),
            ("multi_component_temporal_review","chains","chain_id",10)):
            group = multi[key]
            follow = group["owner_capture_followup"]["rows"]
            self.assertEqual(len(follow),expected)
            self.assertEqual({r[identity] for r in follow},{r["id"] for r in group[original]})
            for rule in follow:
                self.assertFalse(rule["current_admission"])
                self.assertIsNone(rule["actual_result"])
                seen = set()
                for ref in rule["owner_refs"]:
                    folder = 2 if ref["receipt"].endswith("items2.json") else 3
                    for pointer in ref["fields"]:
                        k = (folder,ref["entity_id"],pointer)
                        self.assertNotIn(k,seen)
                        seen.add(k)
                        row = self.rows[k]
                        self.assertEqual(row["observation_pointer"],ref["observation_pointer"])
                        self.assertIn(key+":"+rule[identity],row["multi_field_refs"])
                        count += 1
        self.assertEqual(count,137)

    def test_source_limit_followup_exact_inventory(self):
        from tools.check_research_batch import load
        from collections import Counter
        review = load("management/backlog.json")["active_development"]["client_tooltip_intake"]["unified_item_qa"]["source_limit_followup"]
        expected = {(int(f), e, p) for f, group in self.summary["by_folder"].items() for e, p, state in group["residual_fields"] if state == "source_limit_preserved"}
        rows = review["rows"]
        self.assertEqual(len(rows), 38)
        self.assertEqual({(r["folder"], r["entity_id"], r["pointer"]) for r in rows}, expected)
        self.assertEqual(dict(Counter(r["state"] for r in rows)), review["counts"])
        for r in rows:
            self.assertFalse(r["current_admission"] or r["gameplay_verified"])
            if r["state"] == "reference_addressed":
                self.assertEqual(r["source_id"], "riot_global")
                self.assertTrue(r["source_locator"].startswith("https://wildrift.leagueoflegends.com/"))
                self.assertTrue(r["finding"])

    def test_second_pass_source_limits_no_untriaged_or_silent_promotion(self):
        from tools.check_research_batch import load
        review = load("management/backlog.json")["active_development"]["client_tooltip_intake"]["unified_item_qa"]["source_limit_followup"]
        rows = {(r["entity_id"], r["pointer"]):r for r in review["rows"]}
        self.assertEqual(len(rows),38)
        self.assertEqual(review["second_pass"]["previously_unresolved_reviewed"],34)
        self.assertEqual(review["second_pass"]["untriaged"],0)
        for r in rows.values():
            self.assertNotEqual(r["state"],"open")
            self.assertTrue(r["second_pass"]["sources"])
            self.assertTrue(r["second_pass"]["remaining"])
            self.assertTrue(r["second_pass"]["reopen_on"])
            self.assertFalse(r["current_admission"] or r["gameplay_verified"])
        harmony=rows["item:whispering-circlet","effect.bonus_heal_shield_power_tooltip"]
        self.assertEqual(harmony["state"],"source_conflict")
        self.assertEqual(harmony["second_pass"]["finding"]["owner_conversion_fraction"],.0025)
        self.assertEqual(harmony["second_pass"]["finding"]["publisher_history"][-1],["7.3g",.0018])
        self.assertTrue(harmony["second_pass"]["finding"]["owner_precedence"])
        for name in ("divine-sunderer","trinity-force","lich-bane","iceborn-gauntlet"):
            self.assertEqual(rows["item:"+name,"effect.structure_damage"]["state"],"discovery_only")
        self.assertEqual(rows["item:abyssal-mask","effect.damage_source_scope"]["state"],"reference_addressed")
        self.assertEqual(rows["item:duskblade-of-draktharr","effect.range_scaling_basis"]["state"],"community_reference_addressed")
        self.assertFalse(review["runtime_activation_allowed"] or review["release_admitted"])


class MasterYiOwnerEquipmentConsolidationTests(unittest.TestCase):
    def test_full_source_join(self):
        from tools.owner_item_field_qa import master_yi_overlay
        from tools.check_research_batch import load
        source = current()
        active = load("management/backlog.json")["active_development"]
        champion = load("evidence/owner_client_tooltip_intake_2026-12-12_champions.json")
        result = master_yi_overlay(source, active, champion)
        rows = {r["item_id"]: r for r in result["rows"]}
        self.assertEqual(len(rows), 177)
        self.assertEqual(sum(r["historical_catalog_member"] for r in rows.values()), 175)
        self.assertEqual({i for i,r in rows.items() if not r["historical_catalog_member"]},
                         {"item:fimbulwinter", "item:mejai-s-soulstealer"})
        expected = {(r["folder"], r["entity_id"], r["pointer"]) for r in source["rows"]}
        actual = [(r["folder"], i, r["pointer"]) for i,x in rows.items() for r in x["owner_field_rows"]]
        self.assertEqual(len(actual), 1525)
        self.assertEqual(set(actual), expected)
        self.assertEqual(result["source_limit_count"], 38)
        self.assertEqual(len(result["internal_pair_refs"]), 10)
        self.assertEqual(sum(x["targeted_case"] is not None for x in rows.values()), 60)
        self.assertEqual(result["skill_fields"]["Q"]["base_physical_damage_by_rank"], [20,60,100,140])
        self.assertEqual(result["skill_fields"]["E"]["bonus_ad_ratio"], .25)
        self.assertEqual(result["skill_fields"]["R"]["bonus_attack_speed_by_rank"], [.3,.6,.9])
        self.assertTrue(all(not x["current_admission"] and x["actual_result"] is None for x in rows.values()))
        self.assertTrue(all(not r["current_admission"] and r["actual_result"] is None for x in rows.values() for r in x["owner_field_rows"]))
        self.assertTrue(all(not r["candidate_group_ids"] for r in rows["item:void-staff"]["owner_field_rows"] if r["semantic_role"] == "observation_metadata"))
        self.assertFalse(result["runtime_activation_allowed"] or result["release_admitted"])
        self.assertEqual(result["shared_item_qa"]["repeat_exceptions"],12)
        self.assertEqual(result["shared_item_qa"]["partial_order_chains"],10)

    def test_owner_yi_mechanism_reconciliation(self):
        from tools.check_research_batch import load
        from tools.owner_item_field_qa import master_yi_overlay
        a = load("management/backlog.json")["active_development"]
        c = load("evidence/owner_client_tooltip_intake_2026-12-12_champions.json")
        result = master_yi_overlay(current(), a, c)
        rows = {r["item_id"]: r for r in result["rows"]}
        def v(name, field, folder=3):
            found = [x["owner_value"] for x in rows["item:"+name]["owner_field_rows"]
                     if x["folder"] == folder and x["pointer"] == "effect."+field]
            self.assertEqual(len(found), 1, (name, field))
            return found[0]
        q = result["skill_fields"]["Q"]
        w = result["skill_fields"]["W"]
        # Isolated arithmetic only; no selected joint event order or live dispatch.
        self.assertEqual(min(v("blade-of-the-ruined-king","monster_cap"), max(
            v("blade-of-the-ruined-king","min_damage"), 2000*v("blade-of-the-ruined-king","melee_fraction"))),100)
        self.assertAlmostEqual(v("nashor-s-tooth","attack_on_hit_magic_flat") +
            80*v("nashor-s-tooth","attack_on_hit_ap_fraction"),31)
        self.assertAlmostEqual(v("spear-of-shojin","max_stacks") *
            v("spear-of-shojin","champion_ability_and_passive_damage_bonus_per_stack_fraction"),.12)
        self.assertEqual(v("experimental-hexplate","bonus_attack_speed_fraction"),.4)
        self.assertEqual(v("experimental-hexplate","duration_s"),8)
        self.assertAlmostEqual(2000*v("muramana","bonus_ad_max_mana_fraction"),40)
        self.assertAlmostEqual(2000*v("muramana","attack_on_champion_physical_max_mana_fraction"),30)
        self.assertAlmostEqual(2000*v("muramana","ability_damage_on_champion_physical_max_mana_fraction"),70)
        refund = q["basic_attack_cooldown_reduction_seconds"]
        n = v("navori-quickblades","remaining_basic_ability_cooldown_reduction_fraction")
        self.assertAlmostEqual((10-refund)*(1-n),7.65)
        self.assertAlmostEqual(10*(1-n)-refund,7.5)
        d = v("death-s-dance","incoming_physical_magic_damage_deferred_melee_fraction")
        self.assertAlmostEqual(100*(1-w["damage_reduction_by_rank"][0])*d,13.5)
        self.assertAlmostEqual(100*d,30)  # alternate caller stage, not a chosen order
        self.assertAlmostEqual(v("phantom-dancer","attack_speed_per_stack_fraction")*
            v("phantom-dancer","max_stacks"),.3)
        self.assertIn("fourth",v("hullbreaker","trigger"))
        self.assertAlmostEqual(v("ardent-censer","attack_speed_fraction"),.25)
        self.assertEqual(v("staff-of-flowing-water","bonus_ability_haste"),15)
        self.assertAlmostEqual(v("black-cleaver","armor_reduction_per_stack_fraction")*
            v("black-cleaver","max_stacks"),v("black-cleaver","max_armor_reduction_fraction"))
        self.assertEqual(v("serpent-s-fang","melee_reduction_fraction_formula"),
            "min(0.60,0.40+0.001*bonus_AD)")
        qa = result["mechanism_qa"]
        m = load("knowledge/item_spell_rune_resolution.json")
        self.assertEqual({r["id"] for r in qa["scenario_updates"]},
            {r["id"] for r in a["master_yi_multi_component_start"]["scenarios"]})
        for key, section, ident in (("repeat_exceptions","multi_component_final_bounded_qa","exception_id"),
                                    ("temporal_chains","multi_component_temporal_review","chain_id")):
            source = m[section]["owner_capture_followup"]["rows"]
            self.assertEqual({r["id"]:r["source_field_ref_count"] for r in qa[key]},
                             {r[ident]:len(r["owner_refs"]) for r in source})
        self.assertTrue(all(r["actual_result"] is None and not r["current_admission"]
                         for key in ("scenario_updates","repeat_exceptions","temporal_chains") for r in qa[key]))
        self.assertFalse(qa["runtime_activation_allowed"] or qa["release_admitted"])

    def test_residual_and_cross_review(self):
        from tools.check_research_batch import load
        from tools.owner_item_field_qa import master_yi_overlay
        active = load("management/backlog.json")["active_development"]
        result = master_yi_overlay(current(),active,load("evidence/owner_client_tooltip_intake_2026-12-12_champions.json"))
        rows = {r["item_id"]:r for r in result["rows"]}
        q = result["residual_and_cross_review"]
        self.assertEqual(sum(r["residual_review"] is not None for r in rows.values()),117)
        self.assertTrue(all((r["targeted_case"] is None) != (r["residual_review"] is None) for r in rows.values()))
        self.assertEqual(sum(q["metrics"]["partition"].values()),117)
        for r in rows.values():
            case = r["residual_review"]
            if case:
                if case["disposition"] == "visible_stat_role_reviewed":
                    self.assertFalse(case.get("effect_fields"))
                else:
                    self.assertTrue(case["rule"])
        self.assertEqual({r["id"] for r in q["configuration_reviews"]},
            {r["id"] for r in active["master_yi_multi_component_exception_review"]["loadouts"]})
        for c in q["cross_contexts"]:
            self.assertTrue(set(c["items"]) <= set(rows))
            self.assertTrue(set(c["runes"]) <= {r["rune_id"] for r in active["master_yi_rune_documentary_review"]["rows"]})
            self.assertTrue(set(c["spells"]) <= {s["spell_id"] for s in active["master_yi_spell_documentary_review"]["rows"]})
            self.assertIsNone(c["actual_result"])
            self.assertFalse(c["current_admission"])
        f = result["family_routing"]
        self.assertEqual(f["historical_nominal"],81900)
        self.assertEqual(f["owner_nominal"],82836)
        self.assertEqual(sum(f["historical_partition"].values()),81900)
        self.assertEqual(sum(f["owner_field_partition"].values()),82836)
        self.assertEqual(sum(f["owner_only_candidate_partition"].values()),936)
        self.assertEqual(sum(r["count"] for r in f["matched_transition_rows"]),81900)
        self.assertFalse(f["current_admission"] or result["runtime_activation_allowed"] or result["release_admitted"])
        self.assertIsNone(f["actual_result"])

    def test_final_documentary_acceptance_and_aliases(self):
        from tools.check_research_batch import load
        from tools.owner_item_field_qa import master_yi_overlay
        a = load("management/backlog.json")["active_development"]
        champion = load("evidence/owner_client_tooltip_intake_2026-12-12_champions.json")
        source = current()
        result = master_yi_overlay(source, a, champion)
        fields = {(x["folder"], r["item_id"], x["pointer"]):x
                  for r in result["rows"] for x in r["owner_field_rows"]}
        aliases = {k:(v["alias_of"]["folder"],k[1],v["alias_of"]["pointer"])
                   for k,v in fields.items() if v["alias_of"] is not None}
        expected = {(x["source_fields"][0][0],x["entity_id"],x["source_fields"][0][1]):
                    (x["source_fields"][1][0],x["entity_id"],x["source_fields"][1][1])
                    for x in source["duplicate_field_review"] if x["state"] == "agree"}
        self.assertEqual(aliases,expected)
        self.assertEqual(len(aliases),13)
        self.assertFalse(set(aliases) & set(aliases.values()))
        self.assertEqual(result["reference_field_inventory"],
                         {"receipt_local_fields":1525,"agreeing_aliases":13,"independent_reference_routes":1512})
        for k,v in aliases.items():
            self.assertAlmostEqual(fields[k]["owner_value"],fields[v]["owner_value"])
        self.assertNotIn("residual_rows",result["residual_and_cross_review"])
        self.assertEqual(sum(r["residual_review"] is not None for r in result["rows"]),117)
        self.assertEqual(result["map_metrics"],champion["map_elements_review"]["metrics"])
        qa = result["final_documentary_acceptance"]
        self.assertEqual(qa["state"],"bounded_documentary_scope_accepted_at_verified_baseline")
        self.assertEqual(qa["verified_baseline"],"969dcc0118b8d14be8510585ad91ae5cabe079e5")
        self.assertEqual(len(qa["verified_ci"]),4)
        self.assertTrue(all(r["conclusion"]=="success" and r["head_sha"]==qa["verified_baseline"] for r in qa["verified_ci"]))
        refs = (a["master_yi_ledger_integration"]["added_claim_ids"] +
                a["master_yi_individual_depth"]["added_claim_ids"] +
                [i for r in a["master_yi_individual_depth"]["questions"] for i in r["claim_ids"]] +
                [i for r in a["master_yi_documentary_pairs_item_start"]["pairs"] for i in r["prior_refs"]] +
                [i for k in ("master_yi_rune_documentary_review","master_yi_spell_documentary_review")
                 for r in a[k]["rows"] for i in r["historical_rule_ids"]] +
                champion["map_elements_review"]["yi_claim_ids"])
        ledger = load("knowledge/research.json")["records"]
        ids = {r["id"] for r in ledger}
        self.assertEqual(len(ids),len(ledger))
        self.assertEqual(len(refs),qa["host_qa"]["reference_occurrences"])
        self.assertEqual(len(set(refs)),qa["host_qa"]["unique_referenced_claim_ids"])
        self.assertTrue(set(refs)<=ids)
        self.assertEqual(qa["metrics"]["not_fully_answered"],32)
        self.assertFalse(qa["runtime_activation_allowed"] or qa["release_admitted"] or qa["inter_champion_expanded"])
