"""Read-only owner item field QA. Derive routes from existing receipts; no new fact store."""
import argparse
import json
import math
from collections import Counter, defaultdict
from pathlib import Path
from tools.check_research_batch import load
from tools.owner_documentary import project
from tools.item_rift_scope import current_receipt, owner_items2_documentary
from tools.owner_items3 import owner_items3_documentary, reference_field_usage
from tools.r2_local_reader import read_originals, inherited_index

SOURCES = ("evidence/owner_client_tooltip_intake_2026-12-10.json",
           "evidence/owner_client_tooltip_intake_2026-12-11_items2.json",
           "evidence/owner_client_tooltip_intake_2026-12-11_items3.json")
# Explicit aliases to historical pack fields; no assumption of current values.
STAT_KEYS = dict(max_health="hp", health="hp", attack_damage="ad", ability_haste="haste",
    max_mana="mana", attack_speed_fraction="as", attack_speed_bonus="as", magic_resistance="mr",
    lifesteal_fraction="lifesteal", lifesteal="lifesteal", armor_penetration_fraction="armorPenPct",
    move_speed_fraction="msPct", armor="armor", tenacity_fraction="tenacity",
    armor_penetration_flat="flatArmorPen", critical_chance_fraction="crit", critical_strike_fraction="crit",
    critical_strike_chance="crit", ability_power="ap", mana_regen_fraction="manaRegen",
    mana_regeneration_bonus_fraction="manaRegen", heal_shield_power_fraction="healShield",
    magic_penetration_flat="flatMagicPen", magic_penetration_fraction="magicPenPct",
    move_speed_flat="ms", movement_speed="ms", health_regen_fraction=None,
    adaptive_ad="adaptiveAD", adaptive_ap="adaptiveAP")
FRACTIONS = {"attack_speed_bonus", "lifesteal", "critical_strike_chance"}
INVENTORY = set("hp ad ap armor mr mana haste as crit armorPenPct flatArmorPen magicPenPct flatMagicPen healShield ms".split())
YI = set("ad as hp armor mr ap mana haste lifesteal".split())
SPECIAL = {
    "lifesteal": ("laboratory/dev/combat_defense.js", "inventory.bonuses.lifesteal"),
    "tenacity": ("laboratory/dev/combat_defense.js", "inventory.itemRows.get('tenacity')"),
    "manaRegen": ("laboratory/dev/combat_resources.js", ".bonuses.manaRegen"),
    "adaptiveAD": ("laboratory/dev/combat_inventory.js", "context.questAdaptive"),
    "adaptiveAP": ("laboratory/dev/combat_inventory.js", "context.questAdaptive"),
}
ACQUISITION = set("exclusive_tear_items form_of transforms_to purchase_restriction build_editor_addable upgrade_only upgrade_name_vi upgrade_trigger tear_family_limit team_duplicate_active_limit quest_gold".split())
METADATA = {"visible_passive_text", "absence_not_inferred"}
LIMITS2 = {"limit", "scope_limit", "threshold_equality"}
SPATIAL = set("radius range_bonus_cap attack_range_bonus_flat enemy_champion_radius enemy_champion_charge_radius heal_radius area_radius distance_threshold max_at_distance max_radius_at_damage nearby_radius focus_reveal_radius_around_target radius_scales_with_damage zone_size_scales_with_armor energized_range_bonus_fraction".split())
STATE = set("max_stacks max_stacks_each stack_cap charge_cap max_triggers max_momentum_stacks next_attacks additional_attack_effect_applications extra_on_hit_applications additional_nearby_targets_max additional_nearby_enemy_targets full_stack_every_n_attacks_extra_on_hit lightning_targets_range basic_attack_extra_energize_stacks assist_stacks melee_kill_stacks ranged_kill_stacks death_stack_loss move_speed_threshold_stacks mana_per_spend mana_per_stack mana_per_trigger activation_limit mana_charge_cap mana_charge_gain charges_consumed tribute_charge_cap tribute_condition_visible_gems nearby_minion_death_trigger_when_charges trigger_hits threshold_gain stack_multiplicity".split())
ECONOMY = set("bonus_gold additional_gold early_death_gold gold_per_interval tribute_gold minion_gold_received_fraction monster_gold_reduction_fraction reduced_minion_and_monster_kill_gold minion_kill_gold_recipient tribute_stack_recipient early_death".split())

def leaves(obj, prefix):
    for key, value in (obj or {}).items():
        path = prefix + "." + key
        if isinstance(value, dict):
            yield from leaves(value, path)
        else:
            yield path, value

def key_name(pointer):
    return pointer.rsplit(".", 1)[-1]

def role(pointer, value, limited=False):
    """Route for review, not inferred gameplay semantics or formula eligibility."""
    key = key_name(pointer)
    if limited:
        return "source_limit"
    if key in METADATA:
        return "observation_metadata"
    if key in ACQUISITION:
        return "acquisition_or_transformation"
    if key in ECONOMY:
        return "economy_or_credit"
    if key in SPATIAL or key == "heal_range" and type(value) in (int, float):
        return "spatial_targeting"
    if key in STATE or key.endswith("_stacks"):
        return "counter_or_state"
    if key.endswith(("_s", "_seconds")) or key in {"duration", "cooldown", "omnivamp_duration", "affected_by_item_haste"} or "cooldown_reduction" in key:
        return "timing_or_clock"
    if "threshold" in key or key.endswith(("_trigger", "_eligible", "_blocks")) or key == "trigger":
        return "eligibility_or_threshold"
    if key.endswith("_formula"):
        return "explicit_formula"
    if type(value) in (int, float):
        return "numeric_effect_parameter"
    if isinstance(value, list) and all(type(x) in (int, float) for x in value):
        return "numeric_endpoint_or_series"
    if isinstance(value, (str, bool, list)):
        return "event_or_semantic_rule"
    raise ValueError("unreviewed field shape: " + pointer)

def overlaps(a, b):
    return a == b or a.startswith(b + ".") or b.startswith(a + ".")

def stat_route(key):
    if key not in STAT_KEYS:
        raise ValueError("unreviewed owner stat: " + key)
    mapped = STAT_KEYS[key]
    if mapped in INVENTORY:
        dest, anchor = "named_inventory_aggregate", ("laboratory/dev/combat_inventory.js", "const INVENTORY_STAT_KEYS=")
    elif mapped in SPECIAL:
        dest, anchor = "named_special_consumer", SPECIAL[mapped]
    elif mapped == "msPct":
        dest, anchor = "extra_stat_not_named_movement_model", ("laboratory/dev/combat_inventory.js", "const extraItemStats=")
    else:
        dest, anchor = "no_established_inherited_stat_mapping", None
    return dict(inherited_stat_key=mapped, static_destination=dest, anchor=list(anchor) if anchor else None,
                yi_optimizer_stat_supported=mapped in YI, yi_optimizer_pool_eligibility_established=False,
                owner_value_runtime_consumption_established=False)

def compare(entity, pack, index, key, value):
    loc = index.get(entity)
    item = pack["items"][loc[1][1]] if loc else None
    mapped = "gold" if key == "price_gold" else STAT_KEYS[key]
    prior = (item.get("gold") if key == "price_gold" else item.get("stats", {}).get(mapped)) if item else None
    factor = 100 if key.endswith("_fraction") or key in FRACTIONS else 1
    state = ("unmatched" if type(prior) not in (int, float) else
             "agree" if math.isclose(value*factor, prior, rel_tol=0, abs_tol=1e-9) else "differ")
    return dict(state=state, historical_patch="7.3g", unit_multiplier=factor,
                inherited_pointer=loc[1]+(["gold"] if key == "price_gold" else ["stats", mapped]) if state != "unmatched" else None,
                historical_value=prior if state == "differ" else None, current_admission=False)

def resolve_pointer(doc, pointer):
    if not pointer.startswith("/"):
        raise ValueError("expected absolute document pointer")
    for key in pointer.split("/")[1:]:
        doc = doc[int(key)] if isinstance(doc, list) else doc[key]
    return doc


class _BoundaryChecks:
    """Reference-only checks; collect distinct source fields actually read."""
    def __init__(self):
        self.reads = set()
        self.checks = 0

    def _verify(self, valid, actual, expected):
        if not valid:
            raise ValueError("owner documentary boundary mismatch: %r != %r" % (actual,expected))
        self.checks += 1

    def assertEqual(self, actual, expected):
        self._verify(actual == expected,actual,expected)

    def assertAlmostEqual(self, actual, expected):
        self._verify(math.isclose(actual,expected,rel_tol=0,abs_tol=1e-7),actual,expected)

    def assertFalse(self, actual):
        self._verify(not actual,actual,False)

    def assertIsNone(self, actual):
        self._verify(actual is None,actual,None)

    def assertIn(self, member, actual):
        self._verify(member in actual,member,actual)


class _FieldReader:
    def __init__(self, data, entity, prefix, reads):
        self.data,self.entity,self.prefix,self.reads = data,entity,prefix,reads

    def __getitem__(self, key):
        value = self.data[key]
        pointer = self.prefix+"."+key if self.prefix else key
        if isinstance(value,dict):
            return _FieldReader(value,self.entity,pointer,self.reads)
        self.reads.add((self.entity,pointer))
        return value


def items2_boundary_checks(intake):
    """Reuse the existing 43 conditional-rule regression cases, not a runtime engine.

    Reads include coefficients, endpoints and semantic boundaries. A field read
    does not imply a formula output, automatic eligibility or actual dispatch.
    """
    # Tests use existing owner facts; no duplicate runtime formula tables.
    obs = {x["identity_candidate"]["entity_id"]: x for x in intake["observations"]}
    rules = {r["entity_id"]: r for r in intake["interaction_impact_qa"]["conditional_rules"]}
    checked = set()
    probe = _BoundaryChecks()
    def item(name):
        eid = "item:" + name
        row = obs[eid]
        rule = rules[eid]
        probe.assertEqual(intake["observations"][int(rule["source_pointer"].split("/")[-1])], row)
        probe.assertFalse(rule["current_admission"])
        probe.assertIsNone(rule["actual_result"])
        checked.add(eid)
        return _FieldReader(row,eid,"",probe.reads)
    def effect(name):
        return item(name)["effect"]
    probe.assertEqual(100*effect("sheen")["bonus_physical_damage_base_ad_ratio"], 100)
    probe.assertEqual(2*effect("recurve-bow")["bonus_physical_damage"], 30)
    k = effect("kircheis-shard")
    probe.assertEqual(max(0, k["cooldown_seconds"]-30*k["cooldown_reduction_per_attack_seconds"]), 0)
    for n in ("executioner-s-calling", "oblivion-orb", "bramble-vest"):
        e = effect(n)
        probe.assertAlmostEqual(100*(1-e["grievous_wounds_fraction"]), 60)
        probe.assertEqual(e["duration_seconds"], 3)
        if n == "bramble-vest":
            f = e["retaliation_magic_damage"]
            probe.assertAlmostEqual(f["base"]+100*f["bonus_armor_ratio"], 10)
    probe.assertAlmostEqual(2*(1-effect("warden-s-mail")["attacker_attack_speed_reduction_fraction"]), 1.7)
    e = effect("haunting-guise")
    probe.assertAlmostEqual(min(e["damage_amp_cap_fraction"], 4*e["damage_amp_step_fraction"]), .06)
    probe.assertEqual(effect("verdant-barrier")["cooldown_seconds"], 65)
    probe.assertAlmostEqual(item("mercury-s-treads")["stats"]["tenacity_fraction"], .3)
    for n in ("berserker-s-greaves", "gunmetal-greaves"):
        probe.assertEqual(3*effect(n)["health_restored_per_basic_attack_hit"], 15)
    for n, expected in (("ionian-boots-of-lucidity", 85), ("crimson-lucidity", 80)):
        probe.assertAlmostEqual(100*(1-effect(n)["summoner_spell_cooldown_reduction_fraction"]), expected)
    probe.assertEqual(100*(1-effect("plated-steelcaps")["champion_basic_attack_damage_reduction_fraction"]), 90)
    for n, kind in (("armored-advance", "physical"), ("chainlaced-crushers", "magic")):
        e = effect(n)
        probe.assertEqual([v+2000*e[kind+"_shield_max_hp_ratio"] for v in e[kind+"_shield_base_range"]], [120, 240])
        probe.assertEqual((e["duration_seconds"], e["cooldown_seconds"]), (5, 12))
    for n in ("boots-of-mana", "spellslinger-s-shoes"):
        probe.assertEqual(effect(n)["bonus_true_damage_to_minions"], 18)
    probe.assertEqual(effect("armorcrusher-boots")["out_of_combat_move_speed_flat"], 20)
    for n in ("immortal-treads", "gluttonous-greaves"):
        e = effect(n)
        probe.assertAlmostEqual(e["base_omnivamp_fraction"]+
            min(e["additional_omnivamp_cap_fraction"], 11*e["omnivamp_per_champion_takedown_fraction"]), .10)
        if n == "immortal-treads":
            probe.assertEqual(e["threshold_equality"], "unknown")
            probe.assertAlmostEqual(100*(1+e["below_half_health_healing_effectiveness_fraction"]), 112)
    for n, cd in (("seeker-s-armguard", 150), ("zhonya-s-hourglass", 90)):
        e = effect(n)
        probe.assertEqual((e["duration_seconds"], e["cooldown_seconds"]), (2.5, cd))
    for n in ("quicksilver-sash", "mercurial-scimitar"):
        e = effect(n)
        probe.assertEqual((e["immunity_seconds"], e["post_immunity_duration_seconds"]), (.25, 1.5))
        probe.assertEqual(set(e["unusable_during"]), {"airborne", "knockback"})
    e = effect("mikael-s-blessing")
    probe.assertEqual(set(e["excluded_control"]), {"airborne", "suppression"})
    probe.assertEqual(e["heal_range"], [150,250])
    e = effect("redemption")
    probe.assertEqual((e["delay_seconds"], 2000*e["true_damage_target_max_health_ratio"]), (2.5,200))
    probe.assertEqual(e["heal_level_basis"], "allied unit level")
    e = effect("locket-of-the-iron-solari")
    probe.assertEqual([v*(1-e["repeated_other_locket_shield_reduction_fraction"]) for v in e["shield_range"]], [125,185])
    probe.assertEqual(e["repeat_window_seconds"], 20)
    e = effect("gargoyle-stoneplate")
    probe.assertEqual(e["shield_base"]+500*e["shield_bonus_health_ratio"], 550)
    e = effect("goredrinker")
    probe.assertEqual(100*e["damage_base_ad_ratio"], 175)
    probe.assertEqual(2*(150*e["heal_ad_ratio"]+500*e["heal_missing_health_ratio"]), 160)
    e = effect("stridebreaker")
    probe.assertEqual(100*e["physical_damage_ad_ratio"], 100)
    e = effect("galeforce")
    probe.assertEqual([v+100*e["bonus_ad_ratio"] for v in e["physical_damage_base_range"]], [75,160])
    probe.assertIn("per projectile or total", e["limit"])
    e = effect("hextech-rocketbelt")
    first = e["magic_damage_base"]+100*e["ap_ratio"]
    probe.assertAlmostEqual(first*(1+2*e["additional_rocket_damage_multiplier"]), 150)
    probe.assertAlmostEqual(effect("shurelya-s-battlesong")["move_speed_fraction"], .3)
    e = effect("mejai-s-soulstealer")
    probe.assertEqual(min(e["stack_cap"], 29+e["melee_kill_stacks"])*e["ap_per_stack"], 150)
    probe.assertEqual(max(0, 9-e["death_stack_loss"]), 0)
    probe.assertEqual(effect("hextech-alternator")["bonus_magic_damage_range"], [25,60])
    e = effect("fated-ashes")
    probe.assertEqual((e["bonus_magic_damage_displayed"], e["bonus_magic_damage_to_monsters_displayed"]), (5,15))
    probe.assertIn("tick cadence", e["limit"])
    e = effect("catalyst-of-aeons")
    probe.assertEqual(100*e["mana_restore_damage_from_enemy_champion_ratio"], 15)
    probe.assertEqual(min(e["health_restore_cap_per_event"], 100*e["health_restore_mana_spent_ratio"]), 15)
    e = effect("bami-s-cinder")
    probe.assertAlmostEqual(e["nearby_enemy_magic_damage_per_second_range"][1]*e["minion_monster_damage_multiplier"], 23)
    e = effect("phage")
    probe.assertFalse(e["stacks"])
    probe.assertEqual(e["attack_hit_move_speed_flat"]*e["ranged_multiplier"], 10)
    probe.assertAlmostEqual(100*(1+effect("spectre-s-cowl")["health_regeneration_increase_fraction"]), 250)
    probe.assertEqual(2000*effect("lost-chapter")["mana_restore_max_mana_ratio"], 400)
    # Additional eligible-event arithmetic and boundaries from the same receipt.
    e = effect("crimson-lucidity")["noxus_move_speed"]
    probe.assertAlmostEqual(100*(1+e["melee_fraction"]),110)
    probe.assertAlmostEqual(100*(1+e["ranged_fraction"]),108)
    probe.assertEqual((e["duration_seconds"],e["per_ability_cooldown_seconds"]),(4,4))
    e = effect("gunmetal-greaves")
    probe.assertAlmostEqual(100*(1+e["melee_move_speed_fraction"]),110)
    probe.assertAlmostEqual(100*(1+e["ranged_move_speed_fraction"]),107)
    probe.assertEqual(e["decay_seconds"],2)
    for n in ("boots-of-mana","spellslinger-s-shoes"):
        e = effect(n)
        probe.assertAlmostEqual(100*(1+e["manaless_base_health_regeneration_bonus_fraction"]),150)
    e = effect("immortal-treads")
    probe.assertAlmostEqual(100*(1+e["above_half_health_damage_amp_fraction"]),105)
    probe.assertEqual(e["health_threshold_fraction"],.5)
    probe.assertEqual(e["above_threshold_condition"],"strictly greater than 50% HP")
    probe.assertEqual(e["below_threshold_condition"],"strictly less than 50% HP")
    for n in ("gluttonous-greaves","immortal-treads"):
        e = effect(n)
        probe.assertEqual((e["adaptive_attack_damage"],e["adaptive_ability_power"]),(12,20))
    e = effect("mejai-s-soulstealer")
    probe.assertEqual(min(e["stack_cap"],29+e["ranged_kill_stacks"])*e["ap_per_stack"],150)
    probe.assertEqual(min(e["stack_cap"],29+e["assist_stacks"])*e["ap_per_stack"],150)
    probe.assertAlmostEqual(100*(1+e["bonus_move_speed_fraction"]) if 10>=e["move_speed_threshold_stacks"] else 100,110)
    e = effect("sheen")
    probe.assertEqual((e["window_seconds"],e["cooldown_seconds"]),(10,1.5))
    probe.assertEqual(e["structure_damage_reduced"],True)
    e = effect("kircheis-shard")
    probe.assertEqual(e["bonus_magic_damage"],40)
    e = effect("haunting-guise")
    probe.assertEqual(e["step_seconds"],1)
    e = effect("lost-chapter")
    probe.assertEqual(e["duration_seconds"],3)
    e = effect("hextech-alternator")
    probe.assertEqual(e["cooldown_seconds"],20)
    e = effect("spectre-s-cowl")
    probe.assertEqual(e["duration_seconds"],10)
    e = effect("warden-s-mail")
    probe.assertEqual(e["duration_seconds"],1.5)
    for n in ("quicksilver-sash","mercurial-scimitar"):
        e = effect(n)
        probe.assertAlmostEqual(e["post_immunity_tenacity_fraction"],.3)
        probe.assertAlmostEqual(e["post_immunity_slow_resistance_fraction"],.3)
        probe.assertEqual(e["cooldown_seconds"],60)
    e = effect("stridebreaker")
    probe.assertAlmostEqual(e["slow_fraction"],.4)
    probe.assertEqual((e["slow_seconds"],e["cooldown_seconds"],e["passive_move_speed_flat"],e["passive_duration_seconds"]),(3,25,20,2))
    e = effect("goredrinker")
    probe.assertAlmostEqual(e["omnivamp_fraction"],.08)
    probe.assertEqual(e["cooldown_seconds"],12)
    e = effect("redemption")
    probe.assertEqual(e["heal_range"],[150,350])
    probe.assertEqual(e["cooldown_seconds"],60)
    e = effect("locket-of-the-iron-solari")
    probe.assertEqual((e["duration_seconds"],e["cooldown_seconds"]),(2.5,60))
    e = effect("gargoyle-stoneplate")
    probe.assertEqual((e["decay_seconds"],e["cooldown_seconds"]),(2.5,60))
    e = effect("mikael-s-blessing")
    probe.assertEqual((e["immunity_seconds"],e["cooldown_seconds"]),(.2,75))
    e = effect("shurelya-s-battlesong")
    probe.assertEqual((e["duration_seconds"],e["cooldown_seconds"]),(4,60))
    e = effect("phage")
    probe.assertEqual(e["duration_seconds"],2)
    e = effect("galeforce")
    probe.assertEqual(e["cooldown_seconds"],60)
    e = effect("hextech-rocketbelt")
    probe.assertEqual(e["cooldown_seconds"],30)
    e = effect("fated-ashes")
    probe.assertEqual(e["duration_seconds"],3)
    probe.assertAlmostEqual(100*(1-effect("armored-advance")["champion_basic_attack_damage_reduction_fraction"]),90)
    # Exact trigger and recipient clauses are documentary checks, not a dispatcher.
    # In particular, do not treat every damage event, attack or ally as eligible.
    for name,pointer,expected in (
        ("executioner-s-calling", "trigger", "physical damage to enemy champion"),
        ("sheen", "trigger", "ability use; next basic attack within window"),
        ("recurve-bow", "trigger", "basic attack on hit"),
        ("kircheis-shard", "trigger", "damage enemy champion"),
        ("verdant-barrier", "spell_shield", "blocks next enemy ability"),
        ("haunting-guise", "combat_target", "enemy champion"),
        ("lost-chapter", "trigger", "level up"),
        ("hextech-alternator", "trigger", "damaging ability or empowered attack on champion"),
        ("oblivion-orb", "trigger", "magic damage to enemy champion"),
        ("fated-ashes", "trigger", "damaging ability"),
        ("quicksilver-sash", "active", "removes current crowd control; crowd-control immunity"),
        ("spectre-s-cowl", "trigger", "damage received from enemy champion"),
        ("warden-s-mail", "trigger", "hit by basic attack"),
        ("bramble-vest", "trigger", "when attacked"),
        ("bramble-vest", "grievous_wounds_trigger", "enemy champion hits holder or holder damages that champion"),
        ("boots-of-mana", "trigger", "basic attack or active ability"),
        ("crimson-lucidity", "noxus_move_speed.trigger", "heal or shield allied champion, cast ability, or damage enemy with ability"),
        ("gunmetal-greaves", "trigger", "hit enemy champion"),
        ("chainlaced-crushers", "trigger", "receive magic damage from champion"),
        ("armored-advance", "trigger", "receive physical damage from champion"),
        ("spellslinger-s-shoes", "trigger", "basic attack or active ability"),
        ("stridebreaker", "active", "short dash; physical damage to nearby enemies"),
        ("stridebreaker", "passive_trigger", "deal physical damage"),
        ("goredrinker", "active", "physical damage to nearby enemies; heal per enemy champion hit"),
        ("mercurial-scimitar", "active", "remove current control debuffs; brief control immunity"),
        ("galeforce", "active", "dash in specified direction; three projectiles toward lowest-health enemy near destination, prioritize champions"),
        ("seeker-s-armguard", "active", "stasis: invulnerable and untargetable; cannot move, attack, cast or use items"),
        ("redemption", "active", "target large area; delayed heal allied units and damage enemy champions; usable after death"),
        ("hextech-rocketbelt", "active", "forward dash and cone of rockets"),
        ("hextech-rocketbelt", "additional_rocket_target", "champion or monster hit by more than one rocket"),
        ("zhonya-s-hourglass", "active", "stasis: invulnerable and untargetable; cannot move, attack, cast or use items"),
        ("locket-of-the-iron-solari", "active", "shield self and nearby allied champions"),
        ("gargoyle-stoneplate", "active", "gain shield and increase size, decays"),
        ("mikael-s-blessing", "active", "cleanse one allied champion; immunity and heal"),
        ("shurelya-s-battlesong", "active", "increase nearby allies movement speed"),
        ("immortal-treads", "takedown_stack_target", "champion"),
    ):
        value = effect(name)
        for key in pointer.split("."):
            value = value[key]
        probe.assertEqual(value,expected)
    probe.assertEqual(checked, set(rules))
    probe.assertEqual(len(checked), 43)
    return {"routes":set(probe.reads),"checks":probe.checks,"entities":checked}


def first_reference_usage(projection, intake):
    """Execute existing owner formula recipes; no second set of coefficients."""
    from tools.owner_utilization import build, calculate
    recipes = [f for f in build(projection,intake,{"component_reference_index":[],"pairs":[]})["formula_recipes"]
               if f["entity_id"].startswith("item:")]
    routes = defaultdict(set)
    outputs = {}
    cases = 0
    for recipe in recipes:
        op = recipe["operation"]
        if op not in ("bounded_hit","linear","capped_growth"):
            raise ValueError("new first-receipt item formula requires probe review")
        ident = recipe["id"]
        if ident in outputs or recipe["current_admission"]:
            raise ValueError("duplicate or promoted first-receipt formula")
        values = []
        for amount in (0,1,2000):
            for monster in ((False,True) if op == "bounded_hit" else (False,)):
                result = calculate(recipe,[amount],monster=monster)
                if type(result) not in (int,float) or not math.isfinite(result):
                    raise ValueError("invalid first-receipt formula output")
                values.append(result)
                cases += 1
        outputs[ident] = values
        for p in recipe["parameters"]:
            routes[recipe["entity_id"],p["field"]].add(ident)
    return {"routes":{k:sorted(v) for k,v in routes.items()},"cases":cases,"outputs":outputs}


def first_boundary_checks(projection):
    """Support economy, charge and movement/ward conditions from existing rows."""
    probe = _BoundaryChecks()
    def read(name,raw):
        entity = "item:"+name
        matches = [r for r in projection["rows"] if r["entity_id"]==entity and
                   any(o["raw_field"]==raw for o in r["observations"])]
        if len(matches)!=1 or matches[0]["preferred_documentary_value"] is None:
            raise ValueError("unresolved first-receipt boundary: "+entity+" "+raw)
        row = matches[0]
        probe.reads.add((entity,row["field"]))
        return row["preferred_documentary_value"]
    def eq(name,raw,expected):
        probe.assertEqual(read(name,raw),expected)
    n = "tear-of-the-goddess"
    for raw,expected in (("mana_charge_gain",5),("mana_charge_cap",700),("activation_limit",3),
                         ("activation_window_seconds",10),("tear_family_limit",1)):
        eq(n,raw,expected)
    for n in ("relic-shield","spectral-sickle"):
        for raw,expected in (("team_duplicate_active_limit",1),("tribute_charge_interval_seconds",30),
            ("tribute_charge_cap",3),("charges_consumed",1),("tribute_requires_nearby_ally",True),
            ("nearby_minion_death_trigger_when_charges",3),("quest_gold",750),
            ("minion_kill_gold_recipient","nearest ally"),("tribute_stack_recipient","nearest ally"),
            ("revealed_ward_bonus_damage",1),("ward_bonus_damage_target","revealed enemy green ward")):
            eq(n,raw,expected)
        probe.assertAlmostEqual(100*read(n,"minion_gold_received_fraction"),50)
        probe.assertAlmostEqual(100*(1-read(n,"monster_gold_reduction_fraction")),50)
        eq(n,"heal_health_endpoints",[20,80])
        eq(n,"minion_execute_health_below_ratio",.65)
    for n in ("bulwark-of-the-mountain","black-mist-scythe"):
        for raw,expected in (("interval_seconds",60),("gold_per_interval",60),("upgrade_only",True),
            ("build_editor_addable",False),("growth_ad_ap_mutually_exclusive_adaptive",True),
            ("revealed_ward_bonus_damage",2),("distance_threshold",2500),
            ("partner_speed_requires_moving_toward_partner",True)):
            eq(n,raw,expected)
        probe.assertAlmostEqual(100*(1+read(n,"out_of_combat_move_speed_toward_perfect_partner")),110)
        probe.assertAlmostEqual(100*(1+read(n,"move_speed_beyond_threshold")),130)
    for n in ("relic-shield","spectral-sickle"):
        for raw,expected in (("reduced_minion_and_monster_kill_gold",True),
            ("trigger_damage_targets",["enemy structure","enemy champion"]),
            ("trigger_damage_methods",["basic attack","ability"]),
            ("ward_reveal_sources",["sweeper","control ward","scryer bloom"]),
            ("partner_selection","ally with most Tribute stacks"),
            ("upgrade_trigger","earn displayed quest gold with item")):
            eq(n,raw,expected)
        eq(n,"upgrade_name_vi","Pháo Đài Sơn Thạch" if n=="relic-shield" else "Lưỡi Hái Sương Đen")
    eq("relic-shield","tribute_condition_visible_gems",3)
    eq("relic-shield","ward_bonus_damage",1)
    for n in ("bulwark-of-the-mountain","black-mist-scythe"):
        eq(n,"ward_reveal_sources",["sweeper","control ward","scryer bloom"])
        eq(n,"ward_bonus_damage_target","revealed enemy green ward")
    n = "blade-of-the-ruined-king"
    for raw,expected in (("effect.trigger_hits",3),("effect.duration",1.5),("effect.cooldown",30)):
        eq(n,raw,expected)
    probe.assertAlmostEqual(read(n,"effect.slow"),.3)
    return {"routes":set(probe.reads),"checks":probe.checks}



# Explicitly unresolved basis fields previously routed as generic entity rules.
# Do not count them as a successful formula or eligibility read.
THIRD_RESIDUAL_SOURCE_LIMITS = {
    ("item:duskblade-of-draktharr","effect.range_scaling_basis"),
    ("item:mantle-of-the-twelfth-hour","effect.heal_hp_basis"),
}

def third_boundary_checks(intake):
    """Exact source clauses and numeric boundaries, not a runtime dispatcher."""
    probe = _BoundaryChecks()
    obs = {o["identity_candidate"]["entity_id"]:o for o in intake["observations"]}
    def e(name):
        eid = "item:"+name
        return _FieldReader(obs[eid],eid,"",probe.reads)["effect"]
    for name,key,expected in (
        ("manamune", "trigger", "attack or spend mana"),
        ("experimental-hexplate", "trigger", "cast ultimate"),
        ("black-cleaver", "move_speed_on_physical_damage_flat", 20),
        ("black-cleaver", "move_speed_toward_5_stack_champion_flat", 40),
        ("black-cleaver", "ranged_move_speed_multiplier", 0.5),
        ("blade-of-the-ruined-king", "slow_trigger", "three basic attack or ability hits on enemy champion"),
        ("serylda-s-grudge", "trigger", "damaging active ability or empowered attack"),
        ("hullbreaker", "trigger", "every fourth attack on champions and large monsters; structure clause also shown"),
        ("hullbreaker", "nearby_allied_siege_super_minion_armor_range", [20,130]),
        ("hullbreaker", "nearby_allied_siege_super_minion_mr_range", [10,120]),
        ("hullbreaker", "ranged_owner_minion_resist_bonus_fraction", 0.25),
        ("guardian-angel", "trigger", "lethal damage"),
        ("trinity-force", "move_speed_stacks", False),
        ("youmuu-s-ghostblade", "trigger", "3s after leaving combat with champions"),
        ("duskblade-of-draktharr", "trigger", "first attack on enemy champion"),
        ("fiendhunter-bolts", "trigger", "cast ultimate"),
        ("runaan-s-hurricane", "trigger", "basic attack"),
        ("hexoptics-c44", "range_bonus_trigger", "champion damaged by owner within previous 3s dies"),
        ("yun-tal-wildarrows", "flurry_trigger", "attack enemy champion"),
        ("imperial-mandate", "trigger", "crowd control enemy champion"),
        ("rylai-s-crystal-scepter", "trigger", "damaging abilities and empowered attacks"),
        ("horizon-focus", "trigger", "ability damage to enemy champion from 600 range"),
        ("malignance", "radius_scales_with_damage", True),
        ("cryptbloom", "trigger", "enemy champion dies within 3s of owner's damage"),
        ("seraph-s-embrace", "trigger", "damage drops health below 35%"),
        ("cosmic-drive", "trigger", "magic or true damage to champion"),
        ("infinity-orb", "trigger", "abilities and empowered attacks against enemy below 40% HP"),
        ("yordle-trap", "trigger", "slow or immobilize enemy champion"),
        ("yordle-trap", "bonus_gold_trigger", "owner or ally kills champion while empowered"),
        ("knight-s-vow", "trigger", "designated worthy ally nearby"),
        ("knight-s-vow", "designation", "choose ally on purchase or repurchase"),
        ("mantle-of-the-twelfth-hour", "trigger", "damage drops health below 30%"),
        ("winter-s-approach", "trigger", "attack, spend mana, or receive damage from champion, structure or epic monster"),
        ("fimbulwinter", "trigger", "impair enemy champion movement"),
        ("fimbulwinter", "shield_duration_s", 3),
        ("fimbulwinter", "cooldown_s", 8),
        ("radiant-virtue", "trigger", "cast ultimate"),
        ("radiant-virtue", "heal_target", "owner and allied champions within 1200"),
        ("dawnshroud", "trigger", "immobilize a champion or be immobilized within 400 units near enemy champion"),
        ("hollow-radiance", "trigger", "in combat"),
        ("hollow-radiance", "kill_trigger", "kill neutral monster or enemy"),
        ("dead-man-s-plate", "charge_trigger", "movement"),
        ("dead-man-s-plate", "damage_scales_with_consumed_momentum", True),
        ("kaenic-rookern", "trigger", "no magic damage received for 12s"),
        ("thornmail", "trigger", "receive attack"),
        ("thornmail", "grievous_wounds_trigger", "enemy champion hits owner with attack OR owner deals damage to enemy champion"),
        ("iceborn-gauntlet", "zone_size_scales_with_armor", True),
    ):
        probe.assertEqual(e(name)[key],expected)
    # Separate eligible movement branches; never sum Cleaver movement bonuses.
    c=e("black-cleaver")
    probe.assertEqual(c["move_speed_on_physical_damage_flat"]*c["ranged_move_speed_multiplier"],10)
    probe.assertEqual(c["move_speed_toward_5_stack_champion_flat"]*c["ranged_move_speed_multiplier"],20)
    h=e("hullbreaker")
    for k,expected in (("nearby_allied_siege_super_minion_armor_range",[5,32.5]),
                       ("nearby_allied_siege_super_minion_mr_range",[2.5,30])):
        probe.assertEqual([x*h["ranged_owner_minion_resist_bonus_fraction"] for x in h[k]],expected)
    # Close remaining exact documentary references without creating new rules.
    for name,key,expected in (
        ("muramana","mana_spent_refund_fraction",.15),
        ("fimbulwinter","mana_spent_refund_fraction",.15),
        ("blade-of-the-ruined-king","slow_fraction",.3),
        ("blade-of-the-ruined-king","slow_duration_s",1.5),
        ("blade-of-the-ruined-king","cooldown_s",30),
        ("diadem-of-songs","trigger","owner or ally healed/shielded by owner within last 3s is in combat with enemy champion"),
        ("zeke-s-convergence","trigger","cast ultimate"),
        ("echoes-of-helia","trigger","heal or shield ally"),
        ("echoes-of-helia","consume_all_shards",True),
        ("echoes-of-helia","heal_amount","equal to consumed soul shards"),
        ("ardent-censer","trigger","heal or shield allied champion other than self"),
        ("staff-of-flowing-water","trigger","heal/shield ally"),
        ("harmonic-echo","trigger","heal or shield ally"),
    ):
        probe.assertEqual(e(name)[key],expected)
    # Four distinct existing documentary Tear branches; no runtime shop admission.
    lineage=intake["reconciliation"]["tear_lineage"]
    probe.assertEqual(len(lineage),4)
    probe.assertEqual(len({r["precursor"] for r in lineage}),4)
    probe.assertEqual(len({r["result"] for r in lineage}),4)
    for route in lineage:
        parent,child=route["precursor"],route["result"]
        p,c=e(parent.removeprefix("item:")),e(child.removeprefix("item:"))
        probe.assertEqual(p["transforms_to"],obs[child]["entity_candidate"])
        probe.assertEqual(c["form_of"],obs[parent]["entity_candidate"])
        probe.assertEqual(p["charge_cap"],route["charge_cap"])
        probe.assertEqual(route["charge_cap"],700)
        probe.assertFalse(route["separate_purchase"])
        probe.assertFalse(route["exact_current_admission"])
    for name in ("manamune","archangel-s-staff","seraph-s-embrace","winter-s-approach"):
        probe.assertEqual(e(name)["exclusive_tear_items"],1)
    # Verify the unresolved texts independently; do not add them to read coverage.
    probe.assertEqual(obs["item:duskblade-of-draktharr"]["effect"]["range_scaling_basis"],"not specified")
    probe.assertEqual(obs["item:mantle-of-the-twelfth-hour"]["effect"]["heal_hp_basis"],
                      "HP icon only; bonus versus total not unambiguously specified")
    # Owner-confirmed absence is documentary, not an invented arithmetic recipe.
    v=obs["item:void-staff"]
    probe.assertFalse(v["owner_passive_confirmation"]["passive_present"])
    probe.assertFalse(v["owner_passive_confirmation"]["current_admission"])
    probe.assertFalse(v["owner_passive_confirmation"]["gameplay_verified"])
    probe.assertFalse(v["effect"]["visible_passive_text"])
    probe.assertEqual(v["owner_passive_confirmation"]["source"],"project_owner_direct_confirmation")
    return {"routes":set(probe.reads),"checks":probe.checks}


def audit(first, second, third, records, receipt, pack, index, static_closure, multi):
    p1 = project(first, records)
    p2 = owner_items2_documentary(second, records, receipt)
    p3 = owner_items3_documentary(third, records, receipt)
    formula_usage = reference_field_usage(p3)
    first_usage = first_reference_usage(p1,first)
    first_checks = first_boundary_checks(p1)
    second_checks = items2_boundary_checks(second)
    third_checks = third_boundary_checks(third)
    rows = []
    def add(folder, entity, pointer, value, semantic_role, **kw):
        rows.append(dict(folder=folder, receipt=SOURCES[folder-1], entity_id=entity,
            pointer=pointer, owner_value=value, semantic_role=semantic_role,
            owner_value_runtime_consumption_established=False, current_admission=False, actual_result=None, **kw))
    formulas = defaultdict(list)
    for f in first["reconciliation"]["conditional_formula_recipes"]:
        for field in f["fields"]:
            formulas[f["entity_id"], field].append(f["id"])
    for row in p1["rows"]:
        entity = row["entity_id"]
        if not entity.startswith("item:"):
            continue
        raw = {o["raw_field"] for o in row["observations"]}
        value = row["preferred_documentary_value"]
        price = raw <= {"price", "price_gold", "displayed_price_gold", "gold"}
        names = {key_name(k) for k in raw}
        stat = next(iter(names)) if len(names) == 1 and names <= STAT_KEYS.keys() else None
        add(1, entity, row["field"], value, "acquisition_price" if price else "base_stat" if stat else role(row["field"], value, value is None),
            source_ids=sorted({o["capture_id"] for o in row["observations"]}), source_raw_fields=sorted(raw),
            formula_refs=formulas[entity, row["field"]],
            first_executed_formula_refs=first_usage["routes"].get((entity,row["field"]),[]),
            boundary_read=(entity,row["field"]) in first_checks["routes"],
            exact_trace_refs=[], pool_refs=[], entity_rule_ref=None,
            static_stat_route=stat_route(stat) if stat else None, evidence_state=row["state"],
            **({"historical_comparison": compare(entity, pack, index, "price_gold" if price else stat, value)}
               if (price or stat) and type(value) in (int, float) else {}))
    # Link exact previously reviewed field pointers from the existing multi registry.
    capture_docs = dict(zip(SOURCES, (first, second, third)))
    multi_refs = defaultdict(list)
    for group, row_id in (("multi_component_final_bounded_qa", "exception_id"),
                          ("multi_component_temporal_review", "chain_id")):
        follow = multi[group]["owner_capture_followup"]
        identities=[rule[row_id] for rule in follow["rows"]]
        if len(identities) != len(set(identities)):
            raise ValueError("duplicate multi follow-up identity")
        for rule in follow["rows"]:
            if rule.get("selected_global_order") is not None:
                raise ValueError("unsupported selected global order")
            if rule["current_admission"] or rule["actual_result"] is not None:
                raise ValueError("promoted multi field reference")
            for ref in rule["owner_refs"]:
                obs = resolve_pointer(capture_docs[ref["receipt"]], ref["observation_pointer"])
                entity = obs["identity_candidate"]["entity_id"]
                if entity != ref["entity_id"]:
                    raise ValueError("stale multi field identity")
                visible = dict(leaves(obs.get("effect"), "effect"))
                for pointer in ref["fields"]:
                    if pointer not in visible:
                        raise ValueError("stale multi field pointer")
                    multi_refs[ref["receipt"], entity, pointer].append(group + ":" + rule[row_id])
    q2 = second["interaction_impact_qa"]["final_scope_qa"]
    q3 = third["interaction_impact_qa"]["consumer_audit"]
    routes2 = {r["entity_id"]: r for r in q2["effect_field_routes"]}
    rows3 = {r["entity_id"]: r for r in p3["rows"]}
    for folder, doc, projected, overlay in ((2, second, p2, q2["family_overlay"]), (3, third, p3, q3)):
        projected_ids = {r["entity_id"] for r in projected["rows"]}
        pools = defaultdict(list)
        for route in overlay["pool_routes"]:
            if route["current_admission"]:
                raise ValueError("promoted pool route")
            pools[route["entity_id"]].append(route)
        rules = {r["entity_id"]: i for i, r in enumerate(doc["interaction_impact_qa"]["conditional_rules"])}
        for i, o in enumerate(doc["observations"]):
            entity = o["identity_candidate"]["entity_id"]
            if entity not in projected_ids:
                raise ValueError("missing owner projection identity")
            def pool_refs(pointer):
                return sorted({r["pool"] for r in pools[entity] if any(overlaps(pointer,f) for f in r["source_pointers"])})
            common = dict(source_ids=o["source_file_ids"], observation_pointer="/observations/"+str(i), entity_rule_ref=rules.get(entity))
            for pointer, value in ([("price_gold",o["price_gold"])] if o["price_gold"] is not None else []) + list(leaves(o.get("stats"),"stats")):
                price = pointer == "price_gold"
                key = "price_gold" if price else key_name(pointer)
                add(folder, entity, pointer, value, "acquisition_price" if price else "base_stat",
                    historical_comparison=compare(entity,pack,index,key,value), pool_refs=pool_refs(pointer),
                    static_stat_route=None if price else stat_route(key), exact_trace_refs=[],
                    boundary_read=folder==2 and (entity,pointer) in second_checks["routes"], **common)
            effects = dict(leaves(o.get("effect"),"effect"))
            review = ({f["pointer"]:f for f in routes2[entity]["effect_fields"]} if folder == 2 else
                      {f["pointer"]:f for f in rows3[entity]["fields"] if f["pointer"].startswith("effect.")})
            if set(effects) != set(review):
                raise ValueError("effect leaf inventory mismatch: "+entity)
            for pointer,value in effects.items():
                f = review[pointer]
                if folder == 2:
                    traces = f["consumer_trace_indices"]
                    for t in traces:
                        tr = q2["source_traces"][t]
                        if tr["entity_id"] != entity or tr["current_admission"] or not any(overlaps(pointer,p) for p in tr["fields"]):
                            raise ValueError("stale Items 2 trace")
                    limited = key_name(pointer) in LIMITS2
                    states = sorted({q2["source_traces"][t]["state"] for t in traces})
                else:
                    traces = f["consumer_trace_ids"]
                    limited = (f.get("semantic_review",{}).get("disposition") == "explicit_source_limit"
                               or (entity,pointer) in THIRD_RESIDUAL_SOURCE_LIMITS)
                    states = sorted({t["state"] for t in rows3[entity]["consumer_traces"] if t["id"] in traces})
                semantic = role(pointer,value,limited)
                links = pool_refs(pointer)
                refs = []
                if folder == 3:
                    source = f.get("semantic_review") or f.get("comparison") or {}
                    refs.extend("ledger:" + cid for group in ("reference_claim_ids_agree","reference_claim_ids_differ")
                                for cid in source.get(group, []))
                    static = source.get("static_reference")
                    if static:
                        if static["path"] != "core/knowledge/item_single_static_closure.json":
                            raise ValueError("unreviewed static reference path")
                        original = resolve_pointer(static_closure, static["pointer"])
                        parent = resolve_pointer(static_closure, "/".join(static["pointer"].split("/")[:3]))
                        if (original != static["reference_value"] or parent["entity_id"] != entity
                                or parent["source_patch"] != static["source_patch"]
                                or parent["source_locator"] != static["source_locator"]):
                            raise ValueError("stale owner static reference")
                        refs.append(static["path"] + "#" + static["pointer"])
                cross_refs = multi_refs[SOURCES[folder-1],entity,pointer]
                formula_refs = formula_usage["routes"].get((entity,pointer), []) if folder == 3 else []
                state = ("explicit_source_limit" if limited else "metadata_only" if semantic == "observation_metadata" else
                    "acquisition_review" if semantic == "acquisition_or_transformation" else "named_static_trace" if traces else
                    "existing_family_pointer" if links else "existing_multi_field_pointer" if cross_refs else
                    "isolated_formula_field" if formula_refs else "entity_rule_only" if entity in rules else "existing_documentary_reference" if refs else "documentary_field_only")
                add(folder,entity,pointer,value,semantic,exact_trace_refs=traces,trace_states=states,pool_refs=links,
                    review_state=state,source_limited=limited,documentary_refs=sorted(set(refs)),
                    multi_field_refs=sorted(set(cross_refs)),isolated_formula_refs=formula_refs,
                    boundary_read=(entity,pointer) in (second_checks["routes"] if folder==2 else third_checks["routes"]),**common)
    ids = [(r["folder"],r["entity_id"],r["pointer"]) for r in rows]
    if len(ids) != len(set(ids)):
        raise ValueError("duplicate field audit row")
    actual2 = {(r["entity_id"],r["pointer"]) for r in rows if r["folder"]==2 and r.get("boundary_read")}
    if actual2 != second_checks["routes"]:
        raise ValueError("Items 2 boundary read outside field inventory")
    actual3 = {(r["entity_id"],r["pointer"]) for r in rows if r["folder"]==3 and r.get("boundary_read")}
    if actual3 != third_checks["routes"]:
        raise ValueError("Items 3 boundary read outside field inventory")
    actual1 = {(r["entity_id"],r["pointer"]) for r in rows if r["folder"]==1 and r.get("boundary_read")}
    if actual1 != first_checks["routes"]:
        raise ValueError("Items boundary read outside field inventory")
    return dict(rows=rows,reference_probe_cases=formula_usage["probe_cases"],
        first_formula_probe_cases=first_usage["cases"],first_formula_outputs=first_usage["outputs"],
        first_boundary_checks=first_checks["checks"],second_boundary_checks=second_checks["checks"],
        third_boundary_checks=third_checks["checks"],
        owner_passive_confirmations={r["entity_id"]:r["owner_passive_confirmation"] for r in p3["rows"] if "owner_passive_confirmation" in r},
        scope_compatibility_required=True,runtime_activation_allowed=False,current_admission=False,gameplay_verified=False)


def unified_catalog(rows, receipt, pair, rune, spell, multi):
    """One entity index across all receipts, with independent evidence routes.

    Historical pool membership is not owner-field support. Direct rule incidence
    is not special interaction coverage or executable dispatch.
    """
    entities = defaultdict(list)
    for row in rows:
        entities[row["entity_id"]].append(row)
    catalog = set(receipt["catalog_ids"])
    direct = defaultdict(lambda: defaultdict(set))
    for domain, records in (("item_item", pair["relations"]), ("item_rune", rune["findings"]),
                            ("item_spell", spell["targeted_overlays"]), ("multi_component", multi["mechanism_review"])):
        for rule in records:
            owners = (rule["producer"], rule["consumer"]) if domain == "item_item" else (rule["item"],)
            identity = "|".join((rule["item"], rule["rune"], rule["spell"])) if domain == "multi_component" else rule["id"]
            for entity in set(owners):
                if entity in entities:
                    direct[entity][domain].add(identity)
    prior = {}
    for group in ("root_rule_expansion", "scaling_context_expansion", "temporal_event_expansion"):
        for pool, spec in pair[group]["pools"].items():
            if pool in prior:
                raise ValueError("duplicate historical pool")
            prior[pool] = set(spec["members"])
    for row in pair["qa_review"]["owner_documentary_precedence"]:
        if row.get("pool") in prior:
            prior[row["pool"]].add(row["entity_id"])
    for row in pair["qa_review"]["pool_membership_repairs"]:
        if row["operation"] == "add_reference_membership":
            prior[row["pool"]].add(row["entity_id"])
        elif row["operation"] == "exclude_from_target_reference_membership":
            prior[row["pool"]].discard(row["entity_id"])
    result = []
    for entity, group in sorted(entities.items()):
        folders = sorted({r["folder"] for r in group})
        result.append(dict(entity_id=entity, folders=folders, historical_catalog_member=entity in catalog,
            receipt_field_counts=dict(Counter(str(r["folder"]) for r in group)),
            first_formula_refs=sorted({f for r in group for f in r.get("formula_refs", [])}),
            items3_formula_refs=sorted({f for r in group for f in r.get("isolated_formula_refs", [])}),
            items2_rule_indices=sorted({r["entity_rule_ref"] for r in group if r["folder"] == 2 and r["entity_rule_ref"] is not None}),
            owner_pool_refs=sorted({p for r in group for p in r["pool_refs"]}),
            historical_effective_pool_refs=sorted(p for p, members in prior.items() if entity in members),
            direct_rule_refs={d: sorted(ids) for d, ids in sorted(direct[entity].items())},
            current_admission=False, actual_result=None))
    return result

def cross_receipt_duplicate_review(rows):
    """Compare explicitly equivalent visible fields; keep both provenance paths."""
    by_key = {(r["folder"],r["entity_id"],r["pointer"]):r for r in rows}
    def first(entity, raw):
        candidates = [r for r in rows if r["folder"] == 1 and r["entity_id"] == entity and raw in r["source_raw_fields"]]
        if len(candidates) != 1:
            raise ValueError("ambiguous first receipt field: "+entity+" "+raw)
        return candidates[0]
    links = []
    mappings = {
        "item:boots-of-speed": (2, [("price_gold","price_gold"),("movement_speed","stats.move_speed_flat")]),
        "item:blade-of-the-ruined-king": (3, [
            ("price","price_gold"), ("stats.attack_damage","stats.attack_damage"),
            ("stats.attack_speed_bonus","stats.attack_speed_fraction"), ("stats.lifesteal","stats.lifesteal_fraction"),
            ("effect.target_current_health_ratio_melee","effect.melee_fraction"),
            ("effect.target_current_health_ratio_ranged","effect.basic_attack_on_hit_physical_current_hp_fraction"),
            ("effect.on_hit_minimum","effect.min_damage"), ("effect.on_hit_monster_cap","effect.monster_cap"),
            ("effect.slow","effect.slow_fraction"), ("effect.duration","effect.slow_duration_s"),
            ("effect.cooldown","effect.cooldown_s")])}
    for entity,(folder,fields) in mappings.items():
        for raw,pointer in fields:
            a,b = first(entity,raw),by_key[folder,entity,pointer]
            av,bv = a["owner_value"],b["owner_value"]
            if type(av) not in (int,float) or type(bv) not in (int,float):
                raise ValueError("expected numeric duplicate field")
            links.append(dict(entity_id=entity, source_fields=[[1,a["pointer"]],[folder,pointer]],
                state="agree" if math.isclose(av,bv,rel_tol=0,abs_tol=1e-9) else "conflict_hold",
                current_admission=False))
    return links

def residual_disposition(row):
    if row["semantic_role"]=="source_limit" or row.get("source_limited"):
        return "source_limit_preserved"
    if row["semantic_role"]=="observation_metadata":
        return "metadata_not_gameplay"
    if row["semantic_role"]=="acquisition_or_transformation":
        return "purchase_or_transformation"
    if row.get("pool_refs") or row.get("multi_field_refs") or row.get("documentary_refs"):
        return "exact_documentary_or_interaction_reference"
    if row.get("entity_rule_ref") is not None:
        return "entity_rule_without_exact_field_read"
    return "field_only_requires_review"


def summarize(result):
    rows = result["rows"]
    by = {}
    for f in (1,2,3):
        group = [r for r in rows if r["folder"] == f]
        effects = [r for r in group if r["semantic_role"] not in ("base_stat","acquisition_price")] if f==1 else [r for r in group if "review_state" in r]
        # Distinct dimensions: executed formula reads, boundary fixture reads and static anchors.
        executed = lambda r: bool(r.get("first_executed_formula_refs") or r.get("isolated_formula_refs"))
        by[str(f)] = dict(fields=len(group), semantic_roles=dict(Counter(r["semantic_role"] for r in group)),
            effect_fields=len(effects),
            executed_formula_read_fields=sum(executed(r) for r in effects),
            boundary_read_fields=sum(bool(r.get("boundary_read")) for r in effects),
            field_read_or_static_trace=sum(executed(r) or bool(r.get("boundary_read")) or bool(r["exact_trace_refs"]) for r in effects),
            fields_without_read_or_static_trace=sum(not (executed(r) or r.get("boundary_read") or r["exact_trace_refs"]) for r in effects),
            residual_dispositions=dict(Counter(residual_disposition(r) for r in effects if not (executed(r) or r.get("boundary_read") or r["exact_trace_refs"]))),
            residual_fields=[[r["entity_id"],r["pointer"],residual_disposition(r)] for r in effects
                if not (executed(r) or r.get("boundary_read") or r["exact_trace_refs"])],
            residual_unlinked_fields=[[r["entity_id"],r["pointer"]] for r in effects
                if not (executed(r) or r.get("boundary_read") or r["exact_trace_refs"])
                and residual_disposition(r) in ("field_only_requires_review","entity_rule_without_exact_field_read")],
            isolated_formula_fields=sum(bool(r.get("isolated_formula_refs")) for r in effects),
            isolated_formula_fields_without_static_trace=sum(bool(r.get("isolated_formula_refs")) and not r["exact_trace_refs"] for r in effects), effect_review_states=dict(Counter(r["review_state"] for r in effects if "review_state" in r)),
            untraced_effect_review_states=dict(Counter(r["review_state"] for r in effects if "review_state" in r and not r["exact_trace_refs"])),
            historical_comparison=dict(Counter(r["historical_comparison"]["state"] for r in group if "historical_comparison" in r)),
            stat_destinations=dict(Counter(r["static_stat_route"]["static_destination"] for r in group if r.get("static_stat_route"))))
    catalog = result["catalog"]
    return dict(fields=len(rows),by_folder=by,reference_probe_cases=result["reference_probe_cases"],
        first_formula_probe_cases=result["first_formula_probe_cases"],first_boundary_checks=result["first_boundary_checks"],
        second_boundary_checks=result["second_boundary_checks"],third_boundary_checks=result["third_boundary_checks"],
        owner_confirmed_no_passive=sorted(e for e,c in result["owner_passive_confirmations"].items() if c["passive_present"] is False),
        unified_catalog=dict(identities=len(catalog), historical_members=sum(r["historical_catalog_member"] for r in catalog),
            receipt_identity_counts={str(f):sum(f in r["folders"] for r in catalog) for f in (1,2,3)},
            shared_identities=[r["entity_id"] for r in catalog if len(r["folders"])>1],
            duplicate_field_states=dict(Counter(r["state"] for r in result["duplicate_field_review"])),
            unique_owner_pool_routes=sum(len(r["owner_pool_refs"]) for r in catalog),
            direct_rule_identities={d:len({i for r in catalog for i in r["direct_rule_refs"].get(d,[])})
                                    for d in ("item_item","item_rune","item_spell","multi_component")},
            entities_with_first_formula=sum(bool(r["first_formula_refs"]) for r in catalog),
            entities_with_items2_rule=sum(bool(r["items2_rule_indices"]) for r in catalog),
            entities_with_items3_formula=sum(bool(r["items3_formula_refs"]) for r in catalog)),
        current_admissions=0,runtime_consumption_established=0,gameplay_verified=False)

def current():
    docs = [load(p) for p in SOURCES]
    records = load("knowledge/research.json")["records"]
    receipt = current_receipt(load("knowledge/consumer_demand.json"))
    k, pack = read_originals(Path(__file__).resolve().parents[2]/"laboratory",load("baseline/r2_manifest.json"))
    multi = load("knowledge/item_spell_rune_resolution.json")
    result = audit(*docs,records,receipt,pack,inherited_index(k,pack),
                   load("knowledge/item_single_static_closure.json"),multi)
    result["catalog"] = unified_catalog(result["rows"],receipt,load("knowledge/item_pair_resolution.json"),
        load("knowledge/item_rune_resolution.json"),load("knowledge/item_spell_resolution.json"),multi)
    result["duplicate_field_review"] = cross_receipt_duplicate_review(result["rows"])
    return result


def master_yi_overlay(result, active, champion):
    """Read-only Yi reference join; never an executable combat or purchase model."""
    old = active["master_yi_item_role_depth"]
    prior = {r["item_id"]: r for r in old["identity_routes"] + old["noncatalog_candidates"]}
    catalog = {r["entity_id"]: r for r in result["catalog"]}
    if len(prior) != len(old["identity_routes"]) + len(old["noncatalog_candidates"]) or set(prior) != set(catalog):
        raise ValueError("Yi/item identity scope mismatch")
    receipt = active["master_yi_total_documentary_acceptance"]["owner_equipment_consolidation"]
    limits = active["client_tooltip_intake"]["unified_item_qa"]["source_limit_followup"]["rows"]
    limit_index = {(r["folder"], r["entity_id"], r["pointer"]): r for r in limits}
    cases = {r["item_id"]: r for r in receipt["targeted_cases"]}
    groups = {r["id"]: r for r in old["groups"]}
    review = receipt.get("residual_and_cross_review")
    residual = {r["item_id"]: r for r in review["residual_rows"]} if review else {}
    if review and (len(residual) != len(review["residual_rows"]) or set(cases) & set(residual) or set(cases) | set(residual) != set(catalog)):
        raise ValueError("incomplete or overlapping Yi review partition")
    stat_groups = {"ad": "ad", "ap": "ap", "as": "attack_frequency", "crit": "critical",
        "haste": "cooldown", "hp": "health_defense", "armor": "health_defense", "mr": "health_defense",
        "mana": "mana", "manaRegen": "mana", "lifesteal": "healing", "healShield": "healing",
        "ms": "mobility_cc", "msPct": "mobility_cc", "tenacity": "mobility_cc",
        "armorPenPct": "physical_offense", "flatArmorPen": "physical_offense",
        "magicPenPct": "magic_item_damage", "flatMagicPen": "magic_item_damage"}
    # Alias only the shared audit's explicit agreeing numeric pairs.
    # Keep every receipt-local source row; do not collapse differing semantics.
    aliases = {}
    raw_index = {(r["folder"], r["entity_id"], r["pointer"]): r for r in result["rows"]}
    for link in result["duplicate_field_review"]:
        if link["state"] != "agree":
            continue
        entity = link["entity_id"]
        (f1,p1),(f2,p2) = link["source_fields"]
        left, right = (f1,entity,p1),(f2,entity,p2)
        if left == right or left in aliases or right in aliases or left in aliases.values() or right in aliases.values():
            raise ValueError("overlapping documentary aliases")
        if left not in raw_index or right not in raw_index or f1 >= f2:
            raise ValueError("stale documentary alias")
        lv,rv = raw_index[left]["owner_value"],raw_index[right]["owner_value"]
        if type(lv) not in (int,float) or type(rv) not in (int,float) or not math.isclose(lv,rv,rel_tol=0,abs_tol=1e-9):
            raise ValueError("nonagreeing documentary alias")
        aliases[left] = right
    if len(limit_index) != len(limits) or not set(limit_index) <= set(raw_index):
        raise ValueError("duplicate or stale source limit")
    if len(cases) != len(receipt["targeted_cases"]):
        raise ValueError("duplicate targeted Yi case")
    fields = defaultdict(list)
    seen = set()
    for row in result["rows"]:
        entity = row["entity_id"]
        key = (row["folder"], entity, row["pointer"])
        if key in seen or entity not in catalog:
            raise ValueError("duplicate or unknown Yi field pointer")
        seen.add(key)
        mapped = (row.get("static_stat_route") or {}).get("inherited_stat_key")
        pools = set(row["pool_refs"])
        refs = {g["id"] for g in groups.values() if pools.intersection(g["pools"])}
        if mapped in stat_groups:
            refs.add(stat_groups[mapped])
        if row["semantic_role"] in ("observation_metadata", "acquisition_price", "acquisition_or_transformation"):
            refs = set()
        fields[entity].append(dict(folder=row["folder"], pointer=row["pointer"],
            semantic_role=row["semantic_role"], owner_value=row["owner_value"],
            alias_of=dict(folder=aliases[key][0], pointer=aliases[key][2]) if key in aliases else None,
            candidate_group_ids=sorted(refs),
            owner_pool_refs=row["pool_refs"], static_trace_refs=row["exact_trace_refs"],
            isolated_formula_refs=row.get("isolated_formula_refs", row.get("first_executed_formula_refs", [])),
            source_limit=limit_index[key]["state"] if key in limit_index else None,
            current_admission=False, actual_result=None))
    rows = []
    for entity, entry in sorted(catalog.items()):
        case = cases.get(entity)
        if case and not all((case.get("folder", 3), entity, pointer) in seen for pointer in case["fields"]):
            raise ValueError("missing targeted Yi case field: " + entity)
        residual_case = residual.get(entity)
        if residual_case and not all((residual_case["folder"], entity, ptr) in seen for ptr in residual_case.get("effect_fields", [])):
            raise ValueError("missing residual owner effect field: " + entity)
        prior_groups = set(prior[entity].get("groups", []))
        owner_groups = {g for row in fields[entity] for g in row["candidate_group_ids"]}
        rows.append(dict(item_id=entity, historical_catalog_member=entry["historical_catalog_member"],
            historical_group_ids=sorted(prior_groups), owner_field_group_ids=sorted(owner_groups),
            owner_field_rows=fields[entity], targeted_case=case, residual_review=residual_case,
            owner_pool_refs=entry["owner_pool_refs"], direct_rule_refs=entry["direct_rule_refs"],
            current_admission=False, actual_result=None))
    skill_fields = {r["slot"]: r["fields"] for r in champion["observations"]}
    if set(skill_fields) != set("PQWER"):
        raise ValueError("Yi skill receipt missing slot")
    return dict(scope=receipt["scope"], rows=rows, skill_fields=skill_fields,
        group_definitions=old["groups"], internal_pair_refs=[r["pair"] for r in active["master_yi_documentary_pairs_item_start"]["pairs"]],
        source_limit_count=len(limits), residual_and_cross_review={k:v for k,v in review.items() if k != "residual_rows"} if review else None,
        reference_field_inventory=dict(receipt_local_fields=len(seen), agreeing_aliases=len(aliases), independent_reference_routes=len(seen)-len(aliases)),
        final_documentary_acceptance=receipt.get("final_documentary_acceptance"), map_metrics=champion["map_elements_review"]["metrics"], family_routing=master_yi_family_routing(rows, active) if review else None, mechanism_qa=receipt.get("qa_followup"), shared_item_qa=active["client_tooltip_intake"]["unified_item_qa"]["acceptance"]["counts"],
        current_admission=False, actual_result=None, runtime_activation_allowed=False, release_admitted=False)


def master_yi_family_routing(rows, active):
    """Compare distinct historical and owner-field candidate topology, not game outcomes."""
    families = active["master_yi_multi_component_family_review"]["families"]
    teleport = active["master_yi_multi_component_exception_review"]["teleport_overlay"]
    runes = {r["rune_id"] for r in active["master_yi_rune_documentary_review"]["rows"]}
    spells = {s["spell_id"] for s in active["master_yi_spell_documentary_review"]["rows"]}
    item_ids = {r["item_id"] for r in rows}
    if len(item_ids) != len(rows):
        raise ValueError("duplicate Yi item identities")
    rf = {r: {f["id"] for f in families if r in f["rune_ids"]} for r in runes}
    sf = {s: {f["id"] for f in families if s in f["spell_ids"]} for s in spells}
    sf["spell:teleport"] = set(teleport["family_ids"])
    if not sf["spell:teleport"] <= {f["id"] for f in families}:
        raise ValueError("unknown Teleport family")
    historical = {r["item_id"]: {f["id"] for f in families if r["item_id"] in f["item_ids"]}
                  for r in rows if r["historical_catalog_member"]}
    owner = {r["item_id"]: {f["id"] for f in families
              if set(r["owner_field_group_ids"]).intersection(f["item_groups"])} for r in rows}
    def classify(i, r, s):
        if i & r & s:
            return "shared_family_candidate"
        edges = sum(bool(x) for x in (i & r, i & s, r & s))
        return "bridge_question" if edges >= 2 else "one_edge_only" if edges else "no_mapped_edge"
    def partition(items):
        return dict(Counter(classify(i,r,s) for i in items.values() for r in rf.values() for s in sf.values()))
    prior = partition(historical)
    expected = active["master_yi_multi_component_exception_review"]["routing_overlay"]["partition"]
    if prior != expected:
        raise ValueError("historical family topology drift")
    transitions = Counter()
    for entity, before in historical.items():
        for r in rf.values():
            for s in sf.values():
                transitions[(classify(before,r,s),classify(owner[entity],r,s))] += 1
    return dict(historical_partition=prior, owner_field_partition=partition(owner),
        owner_only_candidate_partition=partition({i:g for i,g in owner.items() if i not in historical}),
        matched_transition_rows=[dict(before=b,after=a,count=n) for (b,a),n in sorted(transitions.items())],
        historical_nominal=len(historical)*len(rf)*len(sf), owner_nominal=len(owner)*len(rf)*len(sf),
        current_admission=False, actual_result=None)

def main():
    p = argparse.ArgumentParser(description=__doc__)
    choice = p.add_mutually_exclusive_group(required=True)
    choice.add_argument("--summary-only",action="store_true")
    choice.add_argument("--entity")
    choice.add_argument("--master-yi",action="store_true")
    p.add_argument("--field")
    a = p.parse_args()
    if (a.summary_only or a.master_yi) and a.field:
        p.error("--field requires --entity")
    result = current()
    if a.master_yi:
        result = master_yi_overlay(result, load("management/backlog.json")["active_development"],
            load("evidence/owner_client_tooltip_intake_2026-12-12_champions.json"))
    elif a.summary_only:
        result = summarize(result)
    else:
        result["rows"] = [r for r in result["rows"] if r["entity_id"] == a.entity and (a.field is None or r["pointer"] == a.field)]
        result.pop("first_formula_outputs",None)
        result["owner_passive_confirmations"] = {k:v for k,v in result["owner_passive_confirmations"].items() if k==a.entity}
        result["catalog"] = [r for r in result["catalog"] if r["entity_id"] == a.entity]
        result["duplicate_field_review"] = [r for r in result["duplicate_field_review"] if r["entity_id"] == a.entity]
        if not result["rows"]:
            p.error("no exact owner field audit row")
    print(json.dumps(result,ensure_ascii=False,sort_keys=True,allow_nan=False))

if __name__ == "__main__":
    main()
