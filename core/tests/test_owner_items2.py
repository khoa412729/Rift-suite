"""Owner documentary navigation stays separate from strict historical claims."""
import unittest
from copy import deepcopy
from tools.check_research_batch import load
from tools.item_rift_scope import current_receipt, owner_items2_documentary, select

class OwnerItems2Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.intake = load("evidence/owner_client_tooltip_intake_2026-12-11_items2.json")
        cls.records = load("knowledge/research.json")["records"]
        cls.receipt = current_receipt(load("knowledge/consumer_demand.json"))

    def test_all_items_and_fields(self):
        r = owner_items2_documentary(self.intake, self.records, self.receipt)
        self.assertEqual(len(r["rows"]), 69)
        self.assertEqual(sum(len(x["fields"]) for x in r["rows"]), 237)
        self.assertEqual(sum(x["historical_strict_catalog_member"] for x in r["rows"]), 68)
        self.assertIsNone(r["observed_patch"])
        self.assertIsNone(r["observed_mode"])
        self.assertFalse(r["canonical_admission"])
        self.assertFalse(r["gameplay_verified"])
        self.assertFalse(r["runtime_activation_allowed"])
        self.assertEqual(len(r["tear_lineage"]), 4)
        self.assertEqual({x["automatic_at_charge"] for x in r["tear_lineage"]}, {700})
        self.assertTrue(all(x["canonical_value"] is None and x["current_shop_legal"] is None for x in r["rows"]))

    def test_history_not_overwritten(self):
        old = select(self.records, self.receipt, "item:seeker-s-armguard", "7.2", "effect.cooldown")
        self.assertEqual(old["records"][0]["record"]["value"], 120)
        r = owner_items2_documentary(self.intake, self.records, self.receipt, "item:seeker-s-armguard", "effect.cooldown")
        v = r["rows"][0]["fields"]["effect.cooldown"]
        self.assertEqual(v["value"], 150)
        self.assertEqual(v["comparison"]["documentary_resolution"]["status"],
                         "historical_difference_preserved_owner_visible_preference_conditional")
        self.assertEqual(select(self.records, self.receipt, "item:seeker-s-armguard", "7.2", "effect.cooldown"), old)

    def test_new_identity_does_not_expand_catalog(self):
        r = owner_items2_documentary(self.intake, self.records, self.receipt, "item:mejai-s-soulstealer")
        self.assertEqual(len(r["rows"]), 1)
        self.assertFalse(r["rows"][0]["historical_strict_catalog_member"])
        with self.assertRaises(ValueError):
            select(self.records, self.receipt, "item:mejai-s-soulstealer", "7.3h")

    def test_ring_and_invalid_locator(self):
        r = owner_items2_documentary(self.intake, self.records, self.receipt)
        components = [x for row in r["rows"] for x in row.get("recipe", {}).get("component_identity_candidates", [])]
        self.assertEqual(len(components), 97)
        self.assertTrue(all(x["entity_id_candidate"] for x in components))
        self.assertEqual(sum(x["entity_id_candidate"] == "item:ring-of-revelation" for x in components), 6)
        bad = deepcopy(self.intake)
        bad["observations"][0]["source_file_ids"] = ["not-in-intake"]
        with self.assertRaises(ValueError):
            owner_items2_documentary(bad, self.records, self.receipt)

    def test_scope_promotion_rejected(self):
        bad = deepcopy(self.intake)
        bad["patch"] = "7.3h"
        with self.assertRaises(ValueError):
            owner_items2_documentary(bad, self.records, self.receipt)


    def test_each_existing_items2_conditional_rule_source_boundary(self):
        # Tests use existing owner facts; no duplicate runtime formula tables.
        obs = {x["identity_candidate"]["entity_id"]: x for x in self.intake["observations"]}
        rules = {r["entity_id"]: r for r in self.intake["interaction_impact_qa"]["conditional_rules"]}
        checked = set()
        def item(name):
            eid = "item:" + name
            row = obs[eid]
            rule = rules[eid]
            self.assertEqual(self.intake["observations"][int(rule["source_pointer"].split("/")[-1])], row)
            self.assertFalse(rule["current_admission"])
            self.assertIsNone(rule["actual_result"])
            checked.add(eid)
            return row
        def effect(name):
            return item(name)["effect"]
        self.assertEqual(100*effect("sheen")["bonus_physical_damage_base_ad_ratio"], 100)
        self.assertEqual(2*effect("recurve-bow")["bonus_physical_damage"], 30)
        k = effect("kircheis-shard")
        self.assertEqual(max(0, k["cooldown_seconds"]-30*k["cooldown_reduction_per_attack_seconds"]), 0)
        for n in ("executioner-s-calling", "oblivion-orb", "bramble-vest"):
            e = effect(n)
            self.assertAlmostEqual(100*(1-e["grievous_wounds_fraction"]), 60)
            self.assertEqual(e["duration_seconds"], 3)
            if n == "bramble-vest":
                f = e["retaliation_magic_damage"]
                self.assertAlmostEqual(f["base"]+100*f["bonus_armor_ratio"], 10)
        self.assertAlmostEqual(2*(1-effect("warden-s-mail")["attacker_attack_speed_reduction_fraction"]), 1.7)
        e = effect("haunting-guise")
        self.assertAlmostEqual(min(e["damage_amp_cap_fraction"], 4*e["damage_amp_step_fraction"]), .06)
        self.assertEqual(effect("verdant-barrier")["cooldown_seconds"], 65)
        self.assertAlmostEqual(item("mercury-s-treads")["stats"]["tenacity_fraction"], .3)
        for n in ("berserker-s-greaves", "gunmetal-greaves"):
            self.assertEqual(3*effect(n)["health_restored_per_basic_attack_hit"], 15)
        for n, expected in (("ionian-boots-of-lucidity", 85), ("crimson-lucidity", 80)):
            self.assertAlmostEqual(100*(1-effect(n)["summoner_spell_cooldown_reduction_fraction"]), expected)
        self.assertEqual(100*(1-effect("plated-steelcaps")["champion_basic_attack_damage_reduction_fraction"]), 90)
        for n, kind in (("armored-advance", "physical"), ("chainlaced-crushers", "magic")):
            e = effect(n)
            self.assertEqual([v+2000*e[kind+"_shield_max_hp_ratio"] for v in e[kind+"_shield_base_range"]], [120, 240])
            self.assertEqual((e["duration_seconds"], e["cooldown_seconds"]), (5, 12))
        for n in ("boots-of-mana", "spellslinger-s-shoes"):
            self.assertEqual(effect(n)["bonus_true_damage_to_minions"], 18)
        self.assertEqual(effect("armorcrusher-boots")["out_of_combat_move_speed_flat"], 20)
        for n in ("immortal-treads", "gluttonous-greaves"):
            e = effect(n)
            self.assertAlmostEqual(e["base_omnivamp_fraction"]+
                min(e["additional_omnivamp_cap_fraction"], 11*e["omnivamp_per_champion_takedown_fraction"]), .10)
            if n == "immortal-treads":
                self.assertEqual(e["threshold_equality"], "unknown")
                self.assertAlmostEqual(100*(1+e["below_half_health_healing_effectiveness_fraction"]), 112)
        for n, cd in (("seeker-s-armguard", 150), ("zhonya-s-hourglass", 90)):
            e = effect(n)
            self.assertEqual((e["duration_seconds"], e["cooldown_seconds"]), (2.5, cd))
        for n in ("quicksilver-sash", "mercurial-scimitar"):
            e = effect(n)
            self.assertEqual((e["immunity_seconds"], e["post_immunity_duration_seconds"]), (.25, 1.5))
            self.assertEqual(set(e["unusable_during"]), {"airborne", "knockback"})
        e = effect("mikael-s-blessing")
        self.assertEqual(set(e["excluded_control"]), {"airborne", "suppression"})
        self.assertEqual(e["heal_range"], [150,250])
        e = effect("redemption")
        self.assertEqual((e["delay_seconds"], 2000*e["true_damage_target_max_health_ratio"]), (2.5,200))
        self.assertEqual(e["heal_level_basis"], "allied unit level")
        e = effect("locket-of-the-iron-solari")
        self.assertEqual([v*(1-e["repeated_other_locket_shield_reduction_fraction"]) for v in e["shield_range"]], [125,185])
        self.assertEqual(e["repeat_window_seconds"], 20)
        e = effect("gargoyle-stoneplate")
        self.assertEqual(e["shield_base"]+500*e["shield_bonus_health_ratio"], 550)
        e = effect("goredrinker")
        self.assertEqual(100*e["damage_base_ad_ratio"], 175)
        self.assertEqual(2*(150*e["heal_ad_ratio"]+500*e["heal_missing_health_ratio"]), 160)
        e = effect("stridebreaker")
        self.assertEqual(100*e["physical_damage_ad_ratio"], 100)
        e = effect("galeforce")
        self.assertEqual([v+100*e["bonus_ad_ratio"] for v in e["physical_damage_base_range"]], [75,160])
        self.assertIn("per projectile or total", e["limit"])
        e = effect("hextech-rocketbelt")
        first = e["magic_damage_base"]+100*e["ap_ratio"]
        self.assertAlmostEqual(first*(1+2*e["additional_rocket_damage_multiplier"]), 150)
        self.assertAlmostEqual(effect("shurelya-s-battlesong")["move_speed_fraction"], .3)
        e = effect("mejai-s-soulstealer")
        self.assertEqual(min(e["stack_cap"], 29+e["melee_kill_stacks"])*e["ap_per_stack"], 150)
        self.assertEqual(max(0, 9-e["death_stack_loss"]), 0)
        self.assertEqual(effect("hextech-alternator")["bonus_magic_damage_range"], [25,60])
        e = effect("fated-ashes")
        self.assertEqual((e["bonus_magic_damage_displayed"], e["bonus_magic_damage_to_monsters_displayed"]), (5,15))
        self.assertIn("tick cadence", e["limit"])
        e = effect("catalyst-of-aeons")
        self.assertEqual(100*e["mana_restore_damage_from_enemy_champion_ratio"], 15)
        self.assertEqual(min(e["health_restore_cap_per_event"], 100*e["health_restore_mana_spent_ratio"]), 15)
        e = effect("bami-s-cinder")
        self.assertAlmostEqual(e["nearby_enemy_magic_damage_per_second_range"][1]*e["minion_monster_damage_multiplier"], 23)
        e = effect("phage")
        self.assertFalse(e["stacks"])
        self.assertEqual(e["attack_hit_move_speed_flat"]*e["ranged_multiplier"], 10)
        self.assertAlmostEqual(100*(1+effect("spectre-s-cowl")["health_regeneration_increase_fraction"]), 250)
        self.assertEqual(2000*effect("lost-chapter")["mana_restore_max_mana_ratio"], 400)
        self.assertEqual(checked, set(rules))
        self.assertEqual(len(checked), 43)
