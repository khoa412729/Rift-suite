"""Read the reconciled owner Items 3 receipt in place; no canonical selector mutation."""
import argparse
import json
import math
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
    def parameter(field, group="effect"):
        pointer = group + "." + field
        matches = [f for f in row["fields"] if f["pointer"] == pointer]
        if len(matches) != 1 or type(matches[0]["value"]) not in (int, float) or not math.isfinite(matches[0]["value"]):
            raise ValueError("unique finite owner coefficient required: " + pointer)
        used[pointer] = matches[0]["value"]
        return used[pointer]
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
    else:
        raise ValueError("no isolated owner arithmetic reviewed for entity")
    if supplied:
        raise ValueError("unexpected inputs")
    return {"entity_id": entity, "source_receipt": projection["source_receipt"],
            "source_file_ids": row["source_file_ids"], "parameter_pointers": sorted(used),
            "inputs": inputs, "conditional_result": result, "conditional_rule": row["conditional_rules"][0],
            "scope_compatibility_required": True, "observed_patch": None, "observed_mode": None,
            "current_admission": False, "actual_result": None, "runtime_activation_allowed": False}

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
