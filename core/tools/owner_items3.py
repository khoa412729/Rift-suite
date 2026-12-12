"""Read the reconciled owner Items 3 receipt in place; no canonical selector mutation."""
import argparse
import json
import math
import re
from decimal import Decimal
from collections import defaultdict
from tools.check_research_batch import load
from tools.item_rift_scope import current_receipt

SOURCE = "evidence/owner_client_tooltip_intake_2026-12-11_items3.json"

def _equal(a, b):
    if type(a) in (int, float) and type(b) in (int, float):
        return math.isclose(a, b, rel_tol=0, abs_tol=1e-9)
    return a == b

def _value(item, pointer):
    parts = pointer.split(".")
    if len(parts) not in (1, 2) or parts[0] not in ("price_gold", "stats", "effect"):
        raise ValueError("invalid Items 3 field pointer")
    value = item
    for part in parts:
        value = value[part]
    return value

def owner_items3_documentary(intake, records, receipt):
    """Return detached documentary rows; scope remains the observed unknown scope."""
    if (intake["source_id"] != "client_observations"
            or intake["counts"]["pending"] != 0
            or intake["counts"]["canonical_admissions"] != 0
            or intake["counts"]["gameplay_tests"] != 0
            or intake["patch"] is not None or intake["mode"] is not None):
        raise ValueError("Items 3 documentary scope mismatch")
    review = intake["reconciliation"]
    impact = intake["interaction_impact_qa"]
    if (review["canonical_admission"] or review["ledger_write"] or review["gameplay_verified"]
            or impact["runtime_activation_allowed"] or impact["release_admitted"]):
        raise ValueError("unsupported Items 3 admission")
    locators = {f["id"] for f in intake["files"]}
    if len(locators) != len(intake["files"]) or len(locators) != intake["counts"]["files"]:
        raise ValueError("Items 3 source inventory mismatch")
    claims = {r["id"]: r for r in records}
    if len(claims) != len(records):
        raise ValueError("duplicate ledger claim")
    aliases = receipt["aliases"]
    catalog = set(receipt["catalog_ids"])
    routes = defaultdict(list)
    for r in review["effect_semantic_review"]["routes"]:
        routes[r["entity_id"]].append(r)
    conditionals = defaultdict(list)
    for r in impact["conditional_rules"]:
        if r["current_admission"] or r["actual_result"] is not None:
            raise ValueError("unsupported Items 3 result")
        conditionals[r["entity_id"]].append(r)
    audit = impact.get("consumer_audit", {})
    traces = defaultdict(list)
    for t in audit.get("source_traces", []):
        if t["current_admission"]:
            raise ValueError("promoted Items 3 trace")
        traces[t["entity_id"]].append(t)
    rows, seen, covered = [], set(), set()
    def verify_refs(eid, field, value, row):
        for group, equal in (("reference_claim_ids_agree", True), ("reference_claim_ids_differ", False)):
            for cid in row[group]:
                ref = claims.get(cid)
                if (not ref or aliases.get(ref["entity_id"], ref["entity_id"]) != eid
                        or ref["field"] != field or _equal(ref["value"], value) != equal):
                    raise ValueError("stale Items 3 reference comparison")
    for i, item in enumerate(intake["observations"]):
        ident = item["identity_candidate"]
        eid = ident["entity_id"]
        if eid in seen or ident["canonical_admission"] is not False or aliases.get(eid, eid) != eid:
            raise ValueError("duplicate or admitted Items 3 identity")
        seen.add(eid)
        if ident["strict_receipt_catalog"] != (eid in catalog):
            raise ValueError("Items 3 catalog boundary changed; review required")
        if not item["source_file_ids"] or not set(item["source_file_ids"]) <= locators:
            raise ValueError("missing Items 3 source locator")
        covered.update(item["source_file_ids"])
        fields, pointers = [], set()
        for c in item["ledger_field_comparison"]:
            pointer = c["observation_pointer"]
            value = _value(item, pointer)
            if pointer in pointers or c["documentary_resolution"]["exact_current_admission"] or c["documentary_resolution"]["gameplay_verified"]:
                raise ValueError("duplicate or promoted Items 3 field")
            verify_refs(eid, c["field"], value, c)
            pointers.add(pointer)
            fields.append({"pointer": pointer, "field": c["field"], "value": value, "comparison": c})
        for r in routes[eid]:
            pointer = r["pointer"]
            value = _value(item, pointer)
            if pointer in pointers or not _equal(value, r["owner_value"]) or r["current_admission"] or r["gameplay_verified"]:
                raise ValueError("duplicate or stale Items 3 effect")
            verify_refs(eid, r.get("field"), value, r)
            pointers.add(pointer)
            fields.append({"pointer": pointer, "field": r.get("field"), "value": value, "semantic_review": r})
        if {k for k in pointers if k.startswith("effect.")} != {"effect." + k for k in item.get("effect", {})}:
            raise ValueError("Items 3 effect coverage mismatch")
        for f in fields:
            if f["pointer"].startswith("effect."):
                links = [t["id"] for t in traces[eid] if f["pointer"] in t["fields"]]
                f["consumer_trace_ids"] = links
                f["consumer_disposition"] = ("named_static_trace" if links else
                    "source_limited_no_named_trace" if f.get("semantic_review", {}).get("disposition") == "explicit_source_limit"
                    else "documentary_only_no_named_trace")
        recipe = item.get("recipe")
        if recipe:
            if recipe["source_file_id"] not in item["source_file_ids"]:
                raise ValueError("missing Items 3 recipe locator")
            comps = recipe["component_identity_candidates"]
            if len(comps) != len(recipe["components_icon_candidates"]) or any(c["entity_id_candidate"] not in catalog for c in comps):
                raise ValueError("unreviewed Items 3 component")
        for c in conditionals[eid]:
            if c["source_pointer"] != "/observations/" + str(i):
                raise ValueError("stale Items 3 conditional source")
        row = {"entity_id": eid, "name_vi": item["entity_candidate"],
               "historical_strict_catalog_member": eid in catalog, "source_file_ids": item["source_file_ids"],
               "fields": fields, "price_gold": item.get("price_gold"), "stats": item.get("stats", {}),
               "effect": item.get("effect", {}), "recipe": recipe,
               "conditional_rules": conditionals[eid], "interaction_routes": impact["identity_routes"][eid],
               "consumer_traces": traces[eid],
               "canonical_value": None, "current_shop_legal": None}
        confirmation = item.get("owner_passive_confirmation")
        if confirmation is not None:
            if (eid != "item:void-staff" or confirmation["source"] != "project_owner_direct_confirmation"
                    or confirmation["passive_present"] is not False or confirmation["current_admission"]
                    or confirmation["gameplay_verified"] or item["effect"]["visible_passive_text"] is not False
                    or conditionals[eid]):
                raise ValueError("unsupported owner passive confirmation")
            row["owner_passive_confirmation"] = confirmation
            row["documentary_passive_present"] = False
        rows.append(row)
    if (seen != set(impact["identity_routes"]) or not set(routes) <= seen or not set(conditionals) <= seen
            or len(seen) != intake["counts"]["distinct_named_items"] or covered != locators):
        raise ValueError("Items 3 coverage mismatch")
    return {"source_receipt": SOURCE, "observed_patch": None, "observed_mode": None,
            "observed_region": intake["region"], "scope_compatibility_required": True,
            "project_navigation_patch": "7.3h", "rows": rows,
            "inventory": review["counts"], "tear_lineage": review["tear_lineage"],
            "consumer_audit_metrics": audit.get("metrics"),
            "canonical_admission": False, "gameplay_verified": False,
            "runtime_activation_allowed": False, "release_admitted": False}

def item_row(projection, entity, field=None):
    """Select one detached row, filtering by explicit field or raw owner pointer."""
    row = next((x for x in projection["rows"] if x["entity_id"] == entity), None)
    if row is None or field is None:
        return row
    return {"entity_id": entity, "name_vi": row["name_vi"],
            "historical_strict_catalog_member": row["historical_strict_catalog_member"],
            "source_file_ids": row["source_file_ids"],
            "fields": [x for x in row["fields"] if field in (x["pointer"], x["field"])],
            "consumer_traces": [t for t in row["consumer_traces"] if any(
                field in (f["pointer"], f["field"]) and t["id"] in f.get("consumer_trace_ids", []) for f in row["fields"])],
            "canonical_value": None, "current_shop_legal": None}


def evaluate_owner_items3_reference(projection, entity, **inputs):
    """Evaluate only an isolated, explicitly eligible documentary event.

    Read coefficients from the reconciled Items 3 fields; reuse the existing
    owner arithmetic primitive. Never select a historical/current winner,
    infer eligibility, choose event order, or modify a combat simulation.
    """
    from tools.owner_utilization import calculate

    row = item_row(projection, entity)
    if (row is None or projection["canonical_admission"] or projection["runtime_activation_allowed"]
            or row["canonical_value"] is not None):
        raise ValueError("unsupported Items 3 reference")
    if len(row["conditional_rules"]) != 1:
        raise ValueError("explicit Items 3 conditional rule required")
    supplied = dict(inputs)
    used = {}
    def source_value(field, group="effect"):
        pointer = group + "." + field
        matches = [f for f in row["fields"] if f["pointer"] == pointer]
        if len(matches) != 1:
            raise ValueError("unique owner field required: " + pointer)
        used[pointer] = matches[0]["value"]
        return used[pointer]
    def parameter(field, group="effect"):
        value = source_value(field, group)
        if type(value) not in (int, float) or not math.isfinite(value) or value < 0:
            raise ValueError("nonnegative finite owner coefficient required: " + field)
        return value
    def endpoints(field):
        value = source_value(field)
        if (not isinstance(value, list) or len(value) != 2
                or any(type(v) not in (int, float) or not math.isfinite(v) or v < 0 for v in value)
                or value[0] > value[1]):
            raise ValueError("ordered owner endpoints required: " + field)
        return value
    def capped_affine(field, variable, amount):
        # Parse only the exact restricted min(cap, base + gain*variable) grammar.
        # No evaluation of arbitrary source text or inferred alternative coefficients.
        raw = source_value(field)
        n = r"(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)"
        match = re.fullmatch(r"min\(\s*(" + n + r")\s*,\s*(" + n + r")\s*\+\s*("
                             + n + r")\s*\*\s*" + re.escape(variable) + r"\s*\)", raw) if isinstance(raw, str) else None
        if not match:
            raise ValueError("unreviewed owner formula syntax: " + field)
        cap, base, gain = map(Decimal, match.groups())
        if not 0 <= base <= cap <= 1 or gain < 0:
            raise ValueError("invalid owner reduction formula")
        return float(min(cap, base + gain * Decimal(str(amount))))
    def number(name, integer=False, ratio=False):
        value = supplied.pop(name, None)
        if (type(value) not in (int, float) or not math.isfinite(value) or value < 0
                or (integer and type(value) is not int) or (ratio and value > 1)):
            raise ValueError("invalid input: " + name)
        return value
    def flag(name):
        value = supplied.pop(name, None)
        if type(value) is not bool:
            raise ValueError("boolean input required: " + name)
        return value
    def arithmetic(op, coefficients, arguments, monster=False):
        return calculate({"operation": op, "parameters": [{"value": v} for v in coefficients]},
                         arguments, monster=monster)

    if entity == "item:blade-of-the-ruined-king":
        hp, ranged, monster = number("target_current_health"), flag("ranged"), flag("monster")
        ratio = parameter("basic_attack_on_hit_physical_current_hp_fraction" if ranged else "melee_fraction")
        value = arithmetic("bounded_hit", [ratio, parameter("min_damage"), parameter("monster_cap")],
                           [hp], monster=monster)
        result = {"raw_physical_per_eligible_on_hit": value}
    elif entity == "item:luden-s-echo":
        ap, count = number("ap"), number("secondary_count", integer=True)
        cap = parameter("additional_nearby_targets_max")
        if count > cap:
            raise ValueError("secondary count exceeds owner tooltip")
        first = arithmetic("affine", [parameter("magic_damage_flat"), parameter("magic_damage_ap_fraction")], [ap])
        extra = arithmetic("affine", [parameter("primary_extra_damage_per_missing_secondary_flat"),
                                      parameter("primary_extra_damage_per_missing_secondary_ap_fraction")], [ap])
        # The extra damage class is not separately specified. Do not emit
        # the combined amount as an established magic damage packet.
        result = {"primary_base_magic": first, "primary_extra_raw_type_unresolved": (cap-count)*extra,
                  "primary_raw_total_before_type_resolution": first+(cap-count)*extra,
                  "secondary_base_magic_each": first, "missing_secondary_slots": cap-count}
    elif entity == "item:the-collector":
        count, hp = number("previous_executions", integer=True), number("target_remaining_ratio", ratio=True)
        growth = parameter("threshold_per_execute_fraction")
        initial = parameter("initial_execute_max_hp_fraction")
        # Decimal tooltip ratios have exact strict boundaries (e.g. 0.05 + 10 * 0.001).
        # Do not use a tolerance that also rejects legitimately lower health.
        threshold = Decimal(str(initial)) + count * Decimal(str(growth))
        if threshold > 1:
            raise ValueError("threshold outside health ratio; actual cap not shown")
        result = {"uncapped_documentary_threshold": float(threshold),
                  "strictly_below_if_no_other_cap": Decimal(str(hp)) < threshold,
                  "gold_per_eligible_execute": parameter("additional_gold")}
    elif entity == "item:dusk-and-dawn":
        ad, ap, hp = number("base_ad"), number("ap"), number("bonus_health")
        result = {
            "raw_magic": arithmetic("dot", [parameter("bonus_magic_base_ad_fraction"),
                                            parameter("bonus_magic_ap_fraction")], [ad, ap]),
            "raw_heal": arithmetic("dot", [parameter("self_heal_bonus_hp_fraction"),
                                           parameter("self_heal_ap_fraction")], [hp, ap]),
            "additional_attack_effect_applications": parameter("additional_attack_effect_applications"),
            "extra_application_delay_s": None, "extra_on_hit_dispatch_count": None}
    elif entity == "item:fimbulwinter":
        mana, multiple, ranged = number("max_mana"), flag("multiple"), flag("ranged")
        raw = arithmetic("affine", [parameter("shield_flat"), parameter("shield_max_mana_fraction")], [mana])
        multi = parameter("shield_increase_if_more_than_one_nearby_enemy_champion_fraction")
        ranged_mult = parameter("ranged_shield_multiplier")
        result = {"raw_shield": raw*(1+multi if multiple else 1)*(ranged_mult if ranged else 1),
                  "bonus_health": mana*parameter("bonus_hp_max_mana_fraction")}
    elif entity == "item:navori-quickblades":
        remaining = number("remaining_basic_cd")
        result = {"remaining_basic_cd_after_one_eligible_attack":
                  remaining*(1-parameter("remaining_basic_ability_cooldown_reduction_fraction"))}
    elif entity == "item:guinsoo-s-rageblade":
        stacks = number("stacks", integer=True)
        cap = parameter("max_stacks")
        if stacks > cap:
            raise ValueError("stack count exceeds owner tooltip")
        bonus = arithmetic("capped_stacks", [parameter("basic_attack_speed_per_stack_fraction"), cap], [stacks])
        result = {"bonus_as_from_stacks": bonus, "raw_magic_per_eligible_on_hit": parameter("attack_on_hit_magic_flat"),
                  "full_stack_extra_period_attacks": parameter("full_stack_every_n_attacks_extra_on_hit"),
                  "extra_applications_if_eligible": parameter("extra_on_hit_applications"), "actual_proc_count": None}
    elif entity == "item:death-s-dance":
        damage, ranged = number("eligible_damage_at_caller_selected_stage"), flag("ranged")
        ad = number("bonus_ad")
        result = {"deferred_damage": damage*parameter("incoming_physical_magic_damage_deferred_ranged_fraction"
                                                       if ranged else "incoming_physical_magic_damage_deferred_melee_fraction"),
                  "debt_duration_s": parameter("debt_duration_s"),
                  "raw_heal_if_qualified_death": ad*parameter("heal_bonus_ad_fraction"),
                  "heal_duration_s": parameter("heal_duration_s"), "actual_tick_order": None}
    elif entity == "item:statikk-shiv":
        # Each target is classified by the caller. No selection or on-hit recursion.
        champions = number("champion_targets", integer=True)
        pve = number("minion_monster_targets", integer=True)
        lo, hi = endpoints("lightning_targets_range")
        if not 1 <= champions+pve <= hi:
            raise ValueError("caller target count outside owner upper bound")
        result = {"raw_magic_per_champion": parameter("magic_damage"),
                  "raw_magic_per_minion_monster": parameter("magic_damage_minions_monsters"),
                  "raw_lightning_magic_total": champions*parameter("magic_damage")+pve*parameter("magic_damage_minions_monsters"),
                  "displayed_target_capacity_range": [lo, hi],
                  "extra_charge_per_eligible_attack": parameter("basic_attack_extra_energize_stacks"),
                  "actual_on_hit_count": None, "actual_target_capacity": None}
    elif entity in ("item:serpent-s-fang", "item:oceanid-s-trident"):
        if entity == "item:serpent-s-fang":
            amount, ranged = number("bonus_ad"), flag("ranged")
            ratio = capped_affine("ranged_reduction_fraction_formula" if ranged else
                                  "melee_reduction_fraction_formula", "bonus_AD", amount)
        else:
            amount, aoe = number("ap"), flag("aoe")
            ratio = capped_affine("aoe_shield_reduction_fraction_formula" if aoe else
                                  "single_target_shield_reduction_fraction_formula", "AP", amount)
        shield = number("eligible_shield_at_caller_selected_stage")
        result = {"isolated_reduction_fraction": ratio, "shield_after_this_reduction_only": shield*(1-ratio),
                  "duration_s": parameter("duration_s"), "combined_or_refresh_policy": None}
    elif entity == "item:frozen-heart":
        speed = number("attack_speed_at_caller_selected_stage")
        result = {"isolated_attack_speed_after_reduction": speed*(1-parameter("attack_speed_reduction_fraction")),
                  "radius": parameter("enemy_champion_radius"), "aura_arbitration": None}
    elif entity == "item:warmog-s-armor":
        raw, bonus_hp, max_hp = number("self_received_heal_or_shield"), number("bonus_health"), number("max_health")
        elapsed = number("damage_free_seconds")
        gate = bonus_hp >= parameter("bonus_hp_threshold") and elapsed >= parameter("damage_free_duration_s")
        result = {"isolated_self_received_amount": raw*(1+parameter("self_heal_shield_increase_fraction")),
                  "documentary_regen_gate_if_no_other_exception": gate,
                  "raw_regen_per_second_if_eligible": max_hp*parameter("max_hp_heal_per_second_fraction") if gate else 0,
                  "wound_and_amplifier_order": None}
    elif entity == "item:randuin-s-omen":
        damage = number("eligible_physical_crit_at_caller_selected_stage")
        stacks = number("stacks", integer=True)
        cap = parameter("max_stacks")
        if stacks > cap:
            raise ValueError("stack count exceeds owner tooltip")
        result = {"isolated_physical_crit_damage": damage*(1-parameter("physical_critical_strike_damage_reduction_fraction")),
                  "move_speed_bonus_from_stacks": stacks*parameter("move_speed_per_stack_fraction"),
                  "slow_resistance_from_stacks": stacks*parameter("slow_resistance_per_stack_fraction"),
                  "stack_refresh_order": None}
    elif entity == "item:sundered-sky":
        ad, missing = number("base_ad"), number("missing_health")
        result = {"isolated_forced_crit_multiplier": parameter("critical_damage_multiplier"),
                  "raw_heal": arithmetic("dot", [parameter("heal_base_ad_fraction"), parameter("heal_missing_hp_fraction")], [ad, missing]),
                  "per_target_cooldown_s": parameter("per_target_cooldown_s"), "crit_modifier_arbitration": None}
    elif entity in ("item:black-cleaver", "item:bloodletter-s-curse"):
        n = number("accepted_applications", integer=True)
        if entity == "item:black-cleaver":
            ratio = arithmetic("capped_growth", [parameter("armor_reduction_per_stack_fraction"),
                              parameter("max_armor_reduction_fraction")], [min(n, parameter("max_stacks"))])
            result = {"isolated_armor_reduction_fraction": ratio}
        else:
            result = {"isolated_mr_reduction_fraction": arithmetic("capped_growth",
                      [parameter("magic_resist_reduction_per_application_fraction"), parameter("maximum_reduction_fraction")], [n])}
        result.update({"duration_s": parameter("duration_s"), "multi_owner_or_penetration_order": None})
    elif entity == "item:muramana":
        mana, ranged = number("max_mana"), flag("ranged")
        result = {"bonus_ad": mana*parameter("bonus_ad_max_mana_fraction"),
                  "raw_physical_per_accepted_attack_target": mana*parameter("attack_on_champion_physical_max_mana_fraction"),
                  "raw_physical_per_accepted_ability_target": mana*parameter("ranged_ability_fraction" if ranged else
                      "ability_damage_on_champion_physical_max_mana_fraction"),
                  "dedup_rule": source_value("limit"), "actual_activation_count": None}
    elif entity == "item:spear-of-shojin":
        n = number("accepted_stacks", integer=True)
        cap = parameter("max_stacks")
        result = {"isolated_damage_bonus_fraction": arithmetic("capped_stacks",
                      [parameter("champion_ability_and_passive_damage_bonus_per_stack_fraction"), cap], [n]),
                  "duration_s": parameter("duration_s"), "per_ability_use_stack_cooldown_s": parameter("per_ability_use_stack_cooldown_s"),
                  "basic_ability_haste": parameter("basic_ability_haste"), "other_amp_order": None}
    elif entity == "item:trinity-force":
        ad = number("base_ad")
        ranged = flag("ranged")
        result = {"raw_physical_nonstructure_spellblade": ad*parameter("spellblade_bonus_physical_base_ad_fraction"),
                  "move_speed_flat_on_eligible_hit": parameter("attack_hit_move_speed_flat")*
                  (parameter("ranged_move_speed_multiplier") if ranged else 1),
                  "window_s": parameter("spellblade_window_s"), "cooldown_s": parameter("spellblade_cooldown_s"),
                  "move_speed_duration_s": parameter("move_speed_duration_s"), "structure_damage": None,
                  "spellblade_selection": None}
    elif entity == "item:divine-sunderer":
        hp, ranged = number("target_champion_max_health"), flag("ranged")
        result = {"raw_physical_vs_champion": hp*parameter("bonus_physical_target_max_hp_ranged_fraction" if ranged else
                      "bonus_physical_target_max_hp_melee_fraction"),
                  "raw_heal_if_eligible_champion": hp*parameter("heal_target_max_hp_ranged_fraction" if ranged else
                      "heal_target_max_hp_melee_fraction"),
                  "window_s": parameter("window_s"), "cooldown_s": parameter("cooldown_s"),
                  "floor_and_structure_damage": None, "spellblade_selection": None}
    elif entity == "item:harmonic-echo":
        amount, shield = number("eligible_amount_at_caller_selected_stage"), flag("shield")
        result = {"raw_secondary_or_fallback_amount": amount*parameter("shield_fraction" if shield else "heal_fraction"),
                  "radius": parameter("radius"), "recipient_rule": source_value("secondary_target"),
                  "fallback_rule": source_value("fallback"), "actual_recipient": None, "recursive_trigger": None}
    elif entity == "item:ardent-censer":
        result = {"isolated_attack_speed_bonus": parameter("attack_speed_fraction"),
                  "raw_bonus_magic_per_eligible_attack": parameter("attack_bonus_magic_flat"),
                  "duration_s": parameter("duration_s"), "recipient_rule": source_value("recipients"),
                  "multi_owner_arbitration": None}
    elif entity == "item:infinity-edge":
        damage = number("ordinary_crit_base_damage_at_caller_selected_stage")
        result = {"ordinary_crit_raw_damage": damage*parameter("critical_damage_multiplier"),
                  "baseline_ordinary_crit_raw_damage": damage*parameter("baseline_critical_damage_multiplier"),
                  "forced_crit_arbitration": None}
    elif entity == "item:kraken-slayer":
        missing, ranged = number("target_missing_health_fraction", ratio=True), flag("ranged")
        bounds = endpoints("bonus_physical_ranged_range" if ranged else "bonus_physical_melee_range")
        factor = 1+missing*parameter("max_damage_increase_fraction")
        result = {"raw_physical_endpoint_range": [v*factor for v in bounds],
                  "actual_level_curve": None, "actual_attack_counter": None}
    elif entity == "item:titanic-hydra":
        # Primary health basis is not established; caller supplies that quantity separately.
        primary_hp = number("caller_selected_primary_health_basis")
        bonus_hp, ranged = number("bonus_health"), flag("ranged")
        mult = parameter("ranged_damage_multiplier") if ranged else 1
        result = {"primary_raw_physical_if_selected_basis_correct": mult*arithmetic("affine",
                  [parameter("primary_bonus_physical_flat"), parameter("primary_bonus_hp_fraction")], [primary_hp]),
                  "rear_raw_physical_per_eligible_target": mult*arithmetic("affine",
                  [parameter("rear_wave_physical_flat"), parameter("rear_wave_bonus_hp_fraction")], [bonus_hp]),
                  "interval_s": parameter("interval_s"), "primary_health_basis": None, "actual_target_order": None}
    elif entity == "item:imperial-mandate":
        damage = number("eligible_damage_at_caller_selected_stage")
        result = {"isolated_amplified_damage": damage*(1+parameter("damage_taken_amplification_fraction")),
                  "mark_duration_s": parameter("mark_duration_s"),
                  "crowd_control_ability_haste_bonus": parameter("crowd_control_ability_haste_bonus"),
                  "eligible_damage_source_and_amp_order": None}
    elif entity == "item:echoes-of-helia":
        damage = number("eligible_pre_mitigation_damage")
        existing = number("existing_stored_shards")
        cap = number("caller_selected_cap")
        lo, hi = endpoints("soul_shard_cap_range")
        if not lo <= cap <= hi or existing > cap:
            raise ValueError("caller cap or stored shards outside owner bounds")
        stored = min(cap, existing+damage*parameter("store_fraction_of_pre_mitigation_damage_to_enemy_champions"))
        result = {"stored_shards_if_eligible": stored, "raw_heal_if_later_eligible_consume": stored,
                  "actual_level_cap": None, "actual_consume_order": None}

    elif entity == "item:eclipse":
        hp, ad, ranged = number("target_max_health"), number("bonus_ad"), flag("ranged")
        result = {"raw_physical": hp*parameter("ranged_fraction" if ranged else "physical_target_max_hp_fraction"),
                  "raw_shield": arithmetic("affine", [parameter("ranged_shield_flat" if ranged else "shield_flat"),
                      parameter("ranged_shield_bonus_ad_fraction" if ranged else "shield_bonus_ad_fraction")], [ad]),
                  "window_s": parameter("window_s"), "shield_duration_s": parameter("shield_duration_s"),
                  "cooldown_s": parameter("cooldown_s"), "damage_shield_order": None}
    elif entity == "item:experimental-hexplate":
        result = {"ultimate_ability_haste": parameter("ultimate_ability_haste"),
                  "bonus_attack_speed_fraction": parameter("bonus_attack_speed_fraction"),
                  "bonus_move_speed_fraction": parameter("bonus_move_speed_fraction"),
                  "duration_s": parameter("duration_s"), "cooldown_s": parameter("cooldown_s"),
                  "refresh_and_cooldown_order": None}
    elif entity == "item:yun-tal-wildarrows":
        n, ranged = number("accepted_attacks", integer=True), flag("ranged")
        result = {"permanent_crit_gain_fraction": arithmetic("capped_growth", [
                  parameter("per_attack_permanent_crit_ranged_fraction" if ranged else "per_attack_permanent_crit_melee_fraction"),
                  parameter("permanent_crit_cap_fraction")], [n]),
                  "flurry_attack_speed_fraction": parameter("flurry_attack_speed_fraction"),
                  "flurry_duration_s": parameter("flurry_duration_s"), "flurry_cooldown_s": parameter("flurry_cooldown_s"),
                  "basic_attack_recovery_s": parameter("basic_attack_cooldown_reduction_s"),
                  "critical_attack_recovery_s": parameter("critical_basic_attack_cooldown_reduction_s"),
                  "actual_attack_credit_or_recovery_order": None}
    elif entity == "item:essence-reaver":
        ad, crit = number("base_ad"), number("crit_percentage_points")
        if crit > 100:
            raise ValueError("caller crit percentage points outside 0..100")
        damage = number("caller_selected_spellblade_damage")
        result = {"raw_physical_spellblade": ad*parameter("spellblade_base_ad_fraction") +
                  min(parameter("spellblade_flat_cap"), crit*parameter("spellblade_flat_per_crit_percentage_point")),
                  "mana_restore_if_selected_damage_basis_correct": damage*parameter("mana_restore_fraction_of_spellblade_damage"),
                  "window_s": parameter("spellblade_window_s"), "cooldown_s": parameter("cooldown_s"),
                  "damage_basis_and_spellblade_order": None}
    elif entity == "item:diadem-of-songs":
        mana, spent = number("max_mana"), number("eligible_ability_mana_spend")
        result = {"raw_heal_per_eligible_interval": mana*parameter("heal_max_mana_fraction"),
                  "mana_refund_if_eligible": spent*parameter("ability_mana_spent_refund_fraction"),
                  "recent_ally_window_s": parameter("recent_ally_window_s"), "heal_interval_s": parameter("heal_interval_s"),
                  "heal_range": parameter("heal_range"), "recipient_rule": source_value("heal_target"),
                  "heal_shield_power_source_text": source_value("bonus_heal_shield_power_tooltip"),
                  "actual_recipient_and_stat_unit_conversion": None}
    elif entity == "item:rod-of-ages":
        n = number("accepted_stacks", integer=True)
        incoming, spent = number("eligible_incoming_damage"), number("eligible_mana_spent")
        n = min(n, parameter("max_stacks"))
        result = {"bonus_health": min(parameter("max_bonus_hp"), n*parameter("hp_per_stack")),
                  "bonus_mana": min(parameter("max_bonus_mana"), n*parameter("mana_per_stack")),
                  "bonus_ap": min(parameter("max_bonus_ap"), n*parameter("ap_per_stack")),
                  "stack_interval_s": parameter("stack_interval_s"),
                  "mana_restore_if_eligible": incoming*parameter("mana_restore_fraction_of_damage_taken_from_enemy_champions"),
                  "raw_heal_from_mana_spend": min(parameter("heal_cap_per_instance"), spent*parameter("heal_fraction_of_mana_spent")),
                  "actual_conversion_or_refund_order": None}
    elif entity == "item:seraph-s-embrace":
        mana, spent = number("max_mana"), number("eligible_mana_spent")
        result = {"bonus_ap": mana*parameter("bonus_ap_max_mana_fraction"),
                  "mana_refund_if_eligible": spent*parameter("mana_spent_refund_fraction"),
                  "raw_shield_if_eligible": mana*parameter("shield_max_mana_fraction"),
                  "threshold_fraction": parameter("threshold_fraction"), "shield_duration_s": parameter("shield_duration_s"),
                  "cooldown_s": parameter("cooldown_s"), "lifeline_selection": None}
    elif entity == "item:blackfire-torch":
        ap, monster, count = number("ap"), flag("monster"), number("affected_count", integer=True)
        result = {"raw_magic_per_second": arithmetic("affine", [
                  parameter("monster_burn_magic_per_second_flat" if monster else "burn_magic_per_second_flat"),
                  parameter("monster_burn_magic_per_second_ap_fraction" if monster else "burn_magic_per_second_ap_fraction")], [ap]),
                  "duration_s": parameter("duration_s"),
                  "nominal_ap_bonus_term_if_each_count_eligible": count*parameter("ap_bonus_per_affected_enemy_champion_or_monster_fraction"),
                  "actual_ap_composition_and_sampling": None}
    elif entity == "item:cryptbloom":
        ap = number("ap")
        result = {"raw_heal_per_eligible_ally": arithmetic("affine", [
                  parameter("heal_allies_from_enemy_corpse_flat"), parameter("heal_ap_fraction")], [ap]),
                  "credit_window_s": parameter("credit_window_s"), "cooldown_s": parameter("cooldown_s"),
                  "actual_radius_and_recipients": None}
    elif entity == "item:kaenic-rookern":
        hp = number("max_health")
        result = {"raw_magic_shield_endpoint_range": [v+hp*parameter("magic_shield_max_hp_fraction")
                                                      for v in endpoints("magic_shield_flat_range")],
                  "magic_damage_free_duration_s": parameter("magic_damage_free_duration_s"),
                  "actual_level_curve_and_refresh": None}
    elif entity == "item:staff-of-flowing-water":
        result = {"bonus_ap": parameter("bonus_ap"), "bonus_ability_haste": parameter("bonus_ability_haste"),
                  "duration_s": parameter("duration_s"), "recipient_rule": source_value("recipients"),
                  "multi_owner_and_self_eligibility": None}
    elif entity == "item:sunfire-aegis":
        hp = number("bonus_health")
        target = supplied.pop("target_class", None)
        if target not in ("champion", "monster", "minion"):
            raise ValueError("explicit target class required")
        raw = arithmetic("affine", [parameter("burn_magic_per_second_flat"),
                                     parameter("burn_magic_per_second_bonus_hp_fraction")], [hp])
        if target == "monster":
            factors = [parameter("monster_damage_multiplier")]*2
        elif target == "minion":
            factors = endpoints("minion_damage_multiplier_range")
        else:
            factors = [1, 1]
        result = {"raw_magic_per_second_endpoint_range": [raw*v for v in factors],
                  "actual_minion_level_curve_and_tick_order": None}
    elif entity == "item:unending-despair":
        hp, damage = number("max_health"), number("caller_selected_damage_dealt")
        result = {"raw_magic_per_eligible_target": hp*parameter("magic_damage_owner_max_hp_fraction"),
                  "raw_heal_if_eligible": damage*parameter("heal_fraction_of_damage_dealt"),
                  "interval_s": parameter("interval_s"), "affected_by_item_haste": source_value("affected_by_item_haste"),
                  "actual_range_damage_basis_and_tick_order": None}
    elif entity == "item:heartsteel":
        hp, damage = number("max_health"), number("caller_selected_damage_dealt")
        result = {"raw_physical": arithmetic("affine", [parameter("bonus_physical_flat"),
                  parameter("bonus_physical_owner_max_hp_fraction")], [hp]),
                  "permanent_hp_gain_if_selected_damage_basis_correct": damage*parameter("permanent_max_hp_gain_fraction_of_damage_dealt"),
                  "charge_radius": parameter("enemy_champion_charge_radius"), "charge_time_s": parameter("charge_time_s"),
                  "per_target_cooldown_s": parameter("per_target_cooldown_s"), "actual_damage_basis": None}
    elif entity in ("item:manamune", "item:archangel-s-staff", "item:winter-s-approach"):
        mana, spent = number("max_mana"), number("eligible_mana_spent")
        output, coefficient = {
            "item:manamune": ("bonus_ad", "bonus_ad_max_mana_fraction"),
            "item:archangel-s-staff": ("bonus_ap", "bonus_ap_max_mana_fraction"),
            "item:winter-s-approach": ("bonus_health", "bonus_hp_max_mana_fraction"),
        }[entity]
        result = {output: mana*parameter(coefficient),
                  "mana_refund_if_eligible": spent*parameter("mana_spent_refund_fraction"),
                  "charge_cap": parameter("charge_cap"), "max_triggers": parameter("max_triggers"),
                  "window_s": parameter("window_s"),
                  "mana_per_eligible_trigger": parameter("mana_per_spend" if entity == "item:archangel-s-staff" else "mana_per_trigger"),
                  "actual_charge_clock_and_transform_order": None}
    elif entity == "item:sterak-s-gage":
        ad, hp = number("base_ad"), number("bonus_health")
        result = {"bonus_ad": ad*parameter("bonus_ad_base_ad_fraction"),
                  "raw_shield_if_eligible": hp*parameter("shield_bonus_hp_fraction"),
                  "threshold_fraction": parameter("threshold_fraction"), "shield_decay_s": parameter("shield_decay_s"),
                  "cooldown_s": parameter("cooldown_s"), "empowerment_duration_s": parameter("size_and_empowerment_duration_s"),
                  "lifeline_arbitration_and_decay_curve": None}
    elif entity == "item:guardian-angel":
        result = {"raw_health_restored_if_eligible": number("base_health")*parameter("restore_base_health_fraction"),
                  "raw_mana_restored_if_eligible": number("max_mana")*parameter("restore_max_mana_fraction"),
                  "stasis_s": parameter("stasis_s"), "cooldown_s": parameter("cooldown_s"),
                  "lethal_event_order": None}
    elif entity in ("item:nashor-s-tooth", "item:wit-s-end"):
        raw = parameter("attack_on_hit_magic_flat")
        if entity == "item:nashor-s-tooth":
            raw += number("ap")*parameter("attack_on_hit_ap_fraction")
        result = {"raw_magic_per_eligible_on_hit": raw, "actual_delivery_count": None}
    elif entity == "item:phantom-dancer":
        stacks = min(number("accepted_stacks", integer=True), parameter("max_stacks"))
        result = {"bonus_attack_speed_fraction": stacks*parameter("attack_speed_per_stack_fraction"),
                  "bonus_move_speed_fraction": stacks*parameter("move_speed_per_stack_fraction"),
                  "duration_s": parameter("duration_s"), "refresh_and_credit_order": None}
    elif entity == "item:rapid-firecannon":
        result = {"isolated_range_bonus": min(parameter("range_bonus_cap"),
                  number("attack_range_at_caller_selected_stage")*parameter("energized_range_bonus_fraction")),
                  "raw_magic_if_eligible": parameter("energized_bonus_magic"), "energized_dispatch_order": None}
    elif entity == "item:runaan-s-hurricane":
        ad, targets = number("ad_at_caller_selected_stage"), number("accepted_secondary_targets", integer=True)
        if targets > parameter("additional_nearby_enemy_targets"):
            raise ValueError("caller target count exceeds displayed maximum")
        bolt = ad*parameter("bolt_ad_fraction")
        result = {"raw_bolt_per_target_before_type_resolution": bolt,
                  "raw_bolt_total_before_type_resolution": targets*bolt,
                  "tooltip_crit_eligible": source_value("bolt_crit_eligible"),
                  "tooltip_on_hit_eligible": source_value("bolt_on_hit_eligible"),
                  "actual_crit_on_hit_delivery_and_legality": None}
    elif entity == "item:lich-bane":
        result = {"raw_magic_nonstructure_spellblade": number("base_ad")*parameter("bonus_magic_base_ad_fraction") +
                  number("ap")*parameter("bonus_magic_ap_fraction"), "window_s": parameter("window_s"),
                  "cooldown_s": parameter("cooldown_s"), "structure_damage_and_spellblade_selection": None}
    elif entity == "item:liandry-s-torment":
        hp, seconds = number("target_max_health"), number("accepted_champion_combat_seconds")
        result = {"raw_magic_per_second": hp*parameter("burn_magic_target_max_hp_per_second_fraction"),
                  "burn_duration_s": parameter("burn_duration_s"),
                  "nominal_damage_bonus_if_linear_time_basis": min(parameter("damage_increase_cap_fraction"),
                  seconds*parameter("damage_increase_per_second_in_champion_combat_fraction")),
                  "displayed_cap_reached_s": parameter("cap_reached_s"), "actual_tick_and_amplification_order": None}
    elif entity == "item:rabadon-s-deathcap":
        result = {"isolated_ap_after_amplification": number("ap_at_caller_selected_stage")*(1+parameter("ap_amplification_fraction")),
                  "actual_ap_composition": None}
    elif entity == "item:thornmail":
        result = {"raw_retaliation_magic": parameter("retaliation_magic_flat") +
                  number("bonus_armor")*parameter("retaliation_magic_bonus_armor_fraction") +
                  number("bonus_health")*parameter("retaliation_magic_bonus_hp_fraction"),
                  "wound_fraction": parameter("grievous_wounds_fraction"),
                  "wound_duration_s": parameter("grievous_wounds_duration_s"), "actual_wound_and_retaliation_order": None}
    elif entity == "item:iceborn-gauntlet":
        result = {"raw_physical_nonstructure_spellblade": number("base_ad")*parameter("aoe_physical_base_ad_fraction") +
                  number("bonus_armor")*parameter("aoe_physical_bonus_armor_fraction"),
                  "window_s": parameter("window_s"), "cooldown_s": parameter("cooldown_s"),
                  "zone_duration_s": parameter("frost_zone_duration_s"), "slow_fraction": parameter("slow_fraction"),
                  "actual_spellblade_selection_and_zone_geometry": None}
    elif entity == "item:stormsurge":
        result = {"raw_delayed_magic_if_eligible": parameter("delayed_magic_damage_flat") +
                  number("ap")*parameter("delayed_magic_damage_ap_fraction"),
                  "nominal_damage_threshold": number("target_max_health")*parameter("target_max_hp_threshold_fraction"),
                  "damage_window_s": parameter("damage_window_s"), "delay_s": parameter("delay_s"),
                  "cooldown_s": parameter("cooldown_s"), "early_death_gold": parameter("early_death_gold"),
                  "move_speed_fraction": parameter("move_speed_bonus_fraction"), "move_speed_duration_s": parameter("move_speed_duration_s"),
                  "actual_credit_and_early_death_order": None}
    elif entity == "item:knight-s-vow":
        result = {"nominal_redirect_if_eligible": number("eligible_ally_damage_at_caller_selected_stage")*parameter("redirect_ally_damage_fraction"),
                  "raw_heal_if_eligible": number("eligible_ally_damage_to_champions")*parameter("heal_from_ally_damage_to_champions_fraction"),
                  "actual_redirect_basis_and_order": None}
    elif entity == "item:riftmaker":
        seconds, hp, ranged = number("accepted_champion_combat_seconds"), number("bonus_health"), flag("ranged")
        result = {"isolated_damage_bonus_fraction": min(parameter("damage_increase_cap_fraction"),
                  seconds*parameter("damage_increase_per_second_in_enemy_champion_combat_fraction")),
                  "bonus_ap": hp*parameter("bonus_ap_bonus_hp_fraction"),
                  "omnivamp_fraction_if_max_eligible": parameter("omnivamp_at_max_ranged_fraction" if ranged else "omnivamp_at_max_melee_fraction"),
                  "actual_clock_and_amplification_order": None}
    elif entity == "item:immortal-shieldbow":
        ranged = flag("ranged")
        result = {"raw_shield_endpoint_range": endpoints("shield_ranged_range" if ranged else "shield_melee_range"),
                  "threshold_fraction": parameter("threshold_fraction"), "duration_s": parameter("duration_s"),
                  "cooldown_s": parameter("cooldown_s"), "lifeline_selection_and_level_curve": None}
    elif entity == "item:maw-of-malmortius":
        result = {"raw_magic_shield_endpoint_range": endpoints("magic_shield_range"),
                  "threshold_fraction": parameter("threshold_fraction"), "duration_s": parameter("shield_duration_s"),
                  "cooldown_s": parameter("cooldown_s"), "omnivamp_fraction": parameter("omnivamp_fraction"),
                  "lifeline_selection_and_level_curve": None}
    elif entity == "item:bloodthirster":
        result = {"raw_shield_cap_endpoint_range": endpoints("shield_cap_range"), "actual_conversion_and_level_curve": None}
    elif entity == "item:abyssal-mask":
        result = {"isolated_magic_damage": number("eligible_magic_damage_at_caller_selected_stage")*(1+parameter("magic_damage_taken_increase_fraction")),
                  "tooltip_amplification_stacks": source_value("amplification_stacks"),
                  "radius": parameter("enemy_champion_radius"), "actual_amplification_source_and_order": None}
    elif entity == "item:hullbreaker":
        ad, hp, ranged, structure = number("base_ad"), number("health_at_caller_selected_basis"), flag("ranged"), flag("structure")
        raw = ad*parameter("structure_base_ad_fraction" if structure else "bonus_physical_base_ad_fraction") + hp*parameter("structure_hp_fraction" if structure else "bonus_physical_hp_fraction")
        result = {"raw_physical_if_eligible": raw*(parameter("ranged_damage_multiplier") if ranged else 1),
                  "actual_health_bucket_and_counter_order": None}
    elif entity == "item:radiant-virtue":
        hp, ranged = number("max_health_at_caller_selected_stage"), flag("ranged")
        result = {"raw_heal_per_second_if_eligible": hp*parameter("heal_per_second_owner_max_hp_fraction")*(parameter("ranged_owner_heal_multiplier") if ranged else 1),
                  "nominal_max_hp_increase_fraction": parameter("max_hp_increase_fraction"),
                  "duration_s": parameter("duration_s"), "radius": parameter("heal_radius"),
                  "cooldown_s": parameter("cooldown_s"), "actual_hp_sampling_and_tick_order": None}
    elif entity == "item:chempunk-chainsword":
        heal = number("eligible_heal")
        result = {"heal_after_this_wound_only": heal*(1-parameter("grievous_wounds_fraction")),
                  "duration_s": parameter("duration_s"), "combined_or_refresh_policy": None}
    elif entity == "item:mortal-reminder":
        heal = number("eligible_heal")
        result = {"heal_after_this_wound_only": heal*(1-parameter("grievous_wounds_fraction")),
                  "duration_s": parameter("duration_s"), "combined_or_refresh_policy": None}
    elif entity == "item:morellonomicon":
        heal = number("eligible_heal")
        result = {"heal_after_this_wound_only": heal*(1-parameter("grievous_wounds_fraction")),
                  "duration_s": parameter("duration_s"), "combined_or_refresh_policy": None}
    elif entity == "item:serylda-s-grudge":
        hp = number("target_health_fraction",ratio=True)
        result = {"slow_if_below_threshold": parameter("slow_fraction") if hp < parameter("target_hp_below_fraction") else 0,
                  "duration_s": parameter("slow_duration_s"), "sampling_stage": None}
    elif entity == "item:overlord-s-bloodmail":
        hp,ad,ratio = number("bonus_health"),number("ad_at_caller_selected_basis"),number("target_self_health_fraction",ratio=True)
        result = {"bonus_ad_from_bonus_hp": hp*parameter("bonus_ad_bonus_hp_fraction"),
                  "maximum_ad_increase_at_caller_basis": ad*parameter("max_ad_increase_fraction") if ratio < parameter("max_effect_below_hp_fraction") else None,
                  "curve_and_bucket": None}
    elif entity == "item:youmuu-s-ghostblade":
        ranged,elapsed = flag("ranged"),number("seconds_since_champion_combat")
        speed = parameter("move_speed_ranged_flat" if ranged else "move_speed_melee_flat")
        result = {"bonus_move_speed_flat_if_eligible": speed if elapsed >= parameter("delay_s") else 0,
                  "combat_clock": None}
    elif entity == "item:duskblade-of-draktharr":
        result = {"raw_physical_endpoint_range": endpoints("bonus_physical_range"),
                  "slow_fraction": parameter("slow_fraction"), "slow_duration_s": parameter("slow_duration_s"),
                  "cooldown_s": parameter("cooldown_s"), "takedown_refreshes_cooldown": source_value("takedown_refreshes_cooldown"),
                  "actual_refresh_order": None}
    elif entity == "item:edge-of-night":
        result = {"cooldown_s": parameter("cooldown_s"),"blocks": source_value("spell_shield_blocks"),
                  "simultaneous_denial_order": None}
    elif entity == "item:banshee-s-veil":
        result = {"cooldown_s": parameter("cooldown_s"),"blocks": source_value("spell_shield_blocks"),
                  "simultaneous_denial_order": None}
    elif entity == "item:fiendhunter-bolts":
        crit = number("normal_crit_damage_at_caller_basis")
        natural = flag("natural_crit")
        basis = number("damage_at_caller_selected_true_basis")
        result = {"guaranteed_crit_raw_at_caller_basis": None if natural else crit*parameter("guaranteed_crit_normal_crit_damage_multiplier"),
                  "nominal_natural_crit_true_bonus_at_caller_basis": basis*parameter("natural_crit_bonus_true_damage_fraction") if natural else None,
                  "ultimate_haste": parameter("ultimate_ability_haste"), "next_attacks": parameter("next_attacks"),
                  "window_s": parameter("window_s"), "bonus_as_fraction": parameter("bonus_attack_speed_fraction"),
                  "cooldown_s": parameter("cooldown_s"), "crit_arbitration": None}
    elif entity == "item:hexoptics-c44":
        damage = number("eligible_attack_damage")
        result = {"raw_attack_damage_endpoint_range": [damage*(1+x) for x in endpoints("attack_damage_amplification_fraction_range")],
                  "max_at_distance": parameter("max_at_distance"), "credit_window_s": parameter("credit_window_s"),
                  "attack_range_bonus_flat": parameter("attack_range_bonus_flat"),"duration_s": parameter("duration_s"),
                  "distance_curve": None}
    elif entity == "item:terminus":
        light,dark = number("light_stacks",integer=True),number("dark_stacks",integer=True)
        cap = parameter("max_stacks_each")
        if light > cap or dark > cap:
            raise ValueError("stack count exceeds displayed cap")
        result = {"raw_light_resistance_endpoint_range": [light*x for x in endpoints("light_armor_and_mr_range_per_stack")],
                  "nominal_dark_pen_fraction": dark*parameter("dark_armor_pen_and_magic_pen_fraction_per_stack"),
                  "displayed_pen_cap_fraction": parameter("armor_pen_and_magic_pen_cap_fraction"),
                  "raw_magic_on_hit": parameter("attack_on_hit_magic_flat"), "stack_duration_s": parameter("stack_duration_s"),
                  "alternation_rule": source_value("attack_alternates"), "cap_scope_and_refresh_order": None}
    elif entity == "item:stormrazor":
        speed = number("move_speed_at_caller_basis")
        result = {"isolated_move_speed_before_caps": speed*(1+parameter("energized_move_speed_fraction")),
                  "raw_magic": parameter("energized_magic_damage"),"duration_s": parameter("move_speed_duration_s"),
                  "charge_order": None}
    elif entity == "item:lord-dominik-s-regard":
        damage = number("eligible_damage")
        result = {"maximum_raw_damage_endpoint": damage*(1+parameter("max_damage_bonus_fraction")),
                  "target_bonus_hp_at_max": parameter("target_bonus_hp_at_max"),"interpolation": None}
    elif entity == "item:whispering-circlet":
        mana,counts = number("eligible_mana_spent"),number("eligible_charge_triggers",integer=True)
        result = {"nominal_charge_growth": min(parameter("charge_cap"),counts*parameter("mana_per_spend")),
                  "raw_mana_refund": mana*parameter("ability_mana_spent_refund_fraction"),
                  "max_triggers": parameter("max_triggers"), "window_s": parameter("window_s"),
                  "stat_unit_and_transformation_dispatch": None}
    elif entity == "item:rylai-s-crystal-scepter":
        speed = number("eligible_move_speed")
        result = {"isolated_move_speed_before_caps": speed*(1-parameter("slow_fraction")),
                  "duration_s": parameter("slow_duration_s"), "combined_slow_policy": None}
    elif entity == "item:horizon-focus":
        damage = number("eligible_damage_at_caller_stage")
        result = {"isolated_amplified_damage": damage*(1+parameter("damage_amplification_fraction")),
                  "distance_threshold": parameter("distance_threshold"), "reveal_duration_s": parameter("reveal_duration_s"),
                  "focus_reveal_radius": parameter("focus_reveal_radius_around_target"),
                  "focus_reveal_duration_s": parameter("focus_reveal_duration_s"),"focus_cooldown_s": parameter("focus_cooldown_s"),
                  "source_and_distance_boundary": None}
    elif entity == "item:malignance":
        ap = number("ap")
        result = {"displayed_magic_amount": parameter("magic_damage_flat")+ap*parameter("magic_damage_ap_fraction"),
                  "ultimate_haste": parameter("ultimate_ability_haste"),"burn_duration_s": parameter("ground_burn_duration_s"),
                  "flat_mr_reduction": parameter("magic_resistance_reduction_flat"),"max_radius_at_damage": parameter("max_radius_at_damage"),
                  "tick_count_and_radius": None}
    elif entity == "item:cosmic-drive":
        result = {"move_speed_flat": parameter("move_speed_flat"),"duration_s": parameter("duration_s"),
                  "movement_cap_order": None}
    elif entity == "item:infinity-orb":
        result = {"additional_critical_damage_fraction": parameter("additional_critical_damage_fraction"),
                  "target_health_threshold_fraction": parameter("target_health_threshold_fraction"),
                  "normal_crit_arbitration": None}
    elif entity == "item:zeke-s-convergence":
        result = {"displayed_total_magic": parameter("total_magic_damage"),"ultimate_haste": parameter("ultimate_ability_haste"),
                  "duration_s": parameter("storm_duration_s"),"radius": parameter("radius"),"slow_fraction": parameter("slow_fraction"),
                  "max_delay_s": parameter("max_delay_if_no_enemy_s"),"cooldown_s": parameter("cooldown_s"),"start_rule": source_value("delayed_start"),
                  "actual_start_and_tick_order": None}
    elif entity == "item:yordle-trap":
        ranged = flag("ranged")
        result = {"attack_speed_fraction": parameter("owner_and_nearby_allies_attack_speed_ranged_fraction" if ranged else "owner_and_nearby_allies_attack_speed_melee_fraction"),
                  "duration_s": parameter("duration_ranged_s" if ranged else "duration_melee_s"),
                  "owner_move_speed_flat": parameter("owner_move_speed_flat"),"bonus_gold": parameter("bonus_gold"),"actual_credit": None}
    elif entity == "item:mantle-of-the-twelfth-hour":
        armor,mr,hp = number("bonus_armor"),number("bonus_mr"),number("health_at_caller_selected_basis")
        delta = armor*parameter("heal_bonus_armor_fraction")+mr*parameter("heal_bonus_mr_fraction")+hp*parameter("heal_hp_fraction")
        result = {"raw_heal_endpoint_range": [x+delta for x in endpoints("heal_level_flat_range")],
                  "threshold_fraction": parameter("threshold_fraction"),"duration_s": parameter("duration_s"),
                  "move_speed_fraction": parameter("move_speed_bonus_fraction"),"tenacity_fraction": parameter("tenacity_bonus_fraction"),
                  "size_fraction": parameter("size_bonus_fraction"),"cooldown_s": parameter("cooldown_s"),"temporary_hp_and_sampling": None}
    elif entity == "item:dawnshroud":
        hp = number("bonus_health")
        result = {"raw_magic": parameter("magic_damage_flat")+hp*parameter("magic_damage_bonus_hp_fraction"),
                  "radius": parameter("radius"),"reveal_duration_s": parameter("reveal_nearby_enemy_champions_duration_s"),
                  "displayed_resistance_increase": parameter("armor_mr_increase_fraction"),
                  "cooldown_s": parameter("cooldown_s"),"resistance_basis_and_duration": None}
    elif entity == "item:hollow-radiance":
        hp = number("bonus_health")
        burn = [x+hp*parameter("burn_magic_per_second_bonus_hp_fraction") for x in endpoints("burn_magic_per_second_flat_range")]
        result = {"raw_burn_magic_endpoint_range": burn,
                  "raw_monster_burn_endpoint_range": [x*parameter("monster_damage_multiplier") for x in burn],
                  "raw_minion_burn_endpoint_range": [x*parameter("minion_damage_multiplier") for x in burn],
                  "burn_duration_s": parameter("burn_duration_s"),
                  "raw_kill_aoe_magic": parameter("kill_aoe_magic_flat")+hp*parameter("kill_aoe_magic_bonus_hp_fraction"),
                  "tick_and_range_curve": None}
    elif entity == "item:dead-man-s-plate":
        result = {"bonus_magic_damage_cap": parameter("bonus_magic_damage_cap"),"max_momentum_stacks": parameter("max_momentum_stacks"),
                  "max_move_speed_flat": parameter("max_move_speed_flat"),"full_stack_melee_slow_fraction": parameter("full_stack_melee_slow_fraction"),
                  "slow_duration_s": parameter("slow_duration_s"),"consume_all_on_attack": source_value("consume_all_on_attack"),
                  "decay_when_movement_restricted": source_value("decay_when_movement_restricted"),"charge_curve": None}
    elif entity == "item:force-of-nature":
        stacks = number("stacks",integer=True)
        cap = parameter("max_stacks")
        if stacks > cap:
            raise ValueError("stack count exceeds displayed cap")
        result = {"full_stack_bonus_magic_resistance": parameter("full_stack_bonus_magic_resistance") if stacks==cap else 0,
                  "full_stack_move_speed_fraction": parameter("full_stack_move_speed_fraction") if stacks==cap else 0,
                  "stack_duration_s": parameter("stack_duration_s"),"refresh_trigger": source_value("refresh_trigger"),"stack_multiplicity": None}
    elif entity == "item:amaranth-s-twinguard":
        armor,mr,stacks = number("bonus_armor"),number("bonus_mr"),number("stacks",integer=True)
        cap = parameter("max_stacks")
        if stacks > cap:
            raise ValueError("stack count exceeds displayed cap")
        result = {"isolated_bonus_armor_at_full_stack": armor*(1+parameter("full_stack_bonus_armor_increase_fraction")) if stacks==cap else armor,
                  "isolated_bonus_mr_at_full_stack": mr*(1+parameter("full_stack_bonus_mr_increase_fraction")) if stacks==cap else mr,
                  "full_stack_size_fraction": parameter("full_stack_size_fraction"),"full_stack_tenacity_fraction": parameter("full_stack_tenacity_fraction"),
                  "stack_interval_s": parameter("stack_interval_s"),"duration_rule": source_value("duration"),"combat_exit_clock": None}
    else:
        raise ValueError("no isolated owner arithmetic reviewed for entity")
    if supplied:
        raise ValueError("unexpected inputs")
    return {"entity_id": entity, "source_receipt": projection["source_receipt"],
            "source_file_ids": row["source_file_ids"], "parameter_pointers": sorted(used),
            "inputs": inputs, "conditional_result": result, "conditional_rule": row["conditional_rules"][0],
            "scope_compatibility_required": True, "observed_patch": None, "observed_mode": None,
            "current_admission": False, "actual_result": None, "runtime_activation_allowed": False}


def reference_field_usage(projection):
    """Derive exact field reads by executing the existing isolated reference probes.

    Probe inputs are synthetic QA fixtures, not gameplay observations. Explore
    each explicit boolean variant and the reviewed Sunfire target classes.
    A field read does not establish runtime use or eligibility.
    """
    from itertools import product
    routes = defaultdict(set)
    cases = 0
    for row in projection["rows"]:
        for rule in row["conditional_rules"]:
            inputs = rule.get("qa_probe_inputs")
            if not isinstance(inputs, dict):
                raise ValueError("missing reviewed reference probe")
            flags = sorted(k for k, v in inputs.items() if type(v) is bool)
            targets = ("champion", "monster", "minion") if row["entity_id"] == "item:sunfire-aegis" else (None,)
            for values in product((False, True), repeat=len(flags)):
                for target in targets:
                    args = dict(inputs, **dict(zip(flags, values)))
                    if target is not None:
                        args["target_class"] = target
                    out = evaluate_owner_items3_reference(projection, row["entity_id"], **args)
                    if out["actual_result"] is not None or out["current_admission"] or out["runtime_activation_allowed"]:
                        raise ValueError("promoted formula probe")
                    cases += 1
                    for pointer in out["parameter_pointers"]:
                        routes[row["entity_id"], pointer].add(row["entity_id"])
    return {"routes": {k: sorted(v) for k, v in routes.items()}, "probe_cases": cases}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    choice = p.add_mutually_exclusive_group(required=True)
    choice.add_argument("--entity")
    choice.add_argument("--summary-only", action="store_true")
    p.add_argument("--field")
    p.add_argument("--formula-inputs", help="JSON object: explicit eligible event inputs; requires --entity")
    p.add_argument("--patch", required=True)
    a = p.parse_args()
    if a.patch != "7.3h" or (a.summary_only and (a.field or a.formula_inputs)) or (a.field and a.formula_inputs):
        p.error("documentary navigation at 7.3h only; observed scope remains unknown")
    out = owner_items3_documentary(load(SOURCE), load("knowledge/research.json")["records"],
                                   current_receipt(load("knowledge/consumer_demand.json")))
    if a.formula_inputs is not None:
        inputs = json.loads(a.formula_inputs)
        if not isinstance(inputs, dict):
            p.error("formula inputs must be an object")
        print(json.dumps(evaluate_owner_items3_reference(out, a.entity, **inputs), ensure_ascii=False, sort_keys=True, allow_nan=False))
        return
    rows = out.pop("rows")
    if a.entity:
        row = item_row({"rows": rows}, a.entity, a.field)
        if row is None:
            p.error("identity not in Items 3")
        out["row"] = row
    print(json.dumps(out, ensure_ascii=False, sort_keys=True))
if __name__ == "__main__":
    main()
