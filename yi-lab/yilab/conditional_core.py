"""Explicit Core-driven, mixed-version internal build sensitivity experiment.

Not an upgrade of the pinned engine. Never used by default or by Strategist.
All parameters are loaded from reviewed Core receipts, not a new knowledge copy.
"""
from copy import deepcopy
from math import isfinite
from .core_reference import REFERENCE_TARGET, R2_MODEL_PATCH, query
from .historical_r2 import model_inputs
from .build_optimizer import request, _optimize, digest

BORK = "Blade of the Ruined King"
# Narrow semantic mapping; values are read from owner projection, not hardcoded.
OWNER_FIELDS = {
    "Long Sword": (("gold", "price", ("gold",)), ("ad", "stats.attack_damage", ("attack_damage",))),
    "Dagger": (("gold", "price", ("price_gold",)), ("as", "stats.attack_speed_bonus", ("attack_speed_bonus",))),
    "Ruby Crystal": (("gold", "price", ("price_gold",)), ("hp", "stats.health", ("max_health",))),
    "Cloth Armor": (("gold", "price", ("price_gold",)), ("armor", "stats.armor", ("armor",))),
    "Null-Magic Mantle": (("gold", "price", ("price_gold",)), ("mr", "stats.magic_resistance", ("magic_resistance",))),
    BORK: (("gold", "price", ("price",)), ("ad", "stats.attack_damage", ("stats.attack_damage",)),
           ("as", "stats.attack_speed_bonus", ("stats.attack_speed_bonus",)),
           ("lifesteal", "stats.lifesteal", ("stats.lifesteal",))),
}
HISTORICAL = {
    "Guinsoo's Rageblade": ("7.3-rageblade-onhit", "item:guinsoos-rageblade"),
    "Wit's End": ("7.3-wits-onhit", "item:wits-end"),
    "Terminus": ("7.3-terminus-onhit", "item:terminus"),
}
POLICIES = {
    "primary_pre_base": {"trigger": "on_attack", "hp_sample": "pre_base"},
    "each_hit_post_base": {"trigger": "on_hit", "hp_sample": "post_base"},
}
LIMITS = [
    "Explicit mixed-version scenario: 7.3g inherited Yi and unoverlaid item stats, 7.3h owner documentary fields, 7.3 historical publisher on-hit coefficients. No patch continuity assumed.",
    "Only BORK current-health physical and three historical flat magic on-hit components; P secondary trigger and health sampling differ across named policies. Neither branch is verified or a guaranteed bound.",
    "BORK slow, Guinsoo stacks and extra dispatch, Terminus alternating stacks, Wit's End other effects, Spellblade, Black Cleaver, Death's Dance, crit, rune and spell effects omitted.",
    "Base attack damage always resolves first; pre_base samples HP before the strike but applies proc afterward; no extra proc on lethal base, no recursive proc, no proc lifesteal or Q on-hit.",
    "All other item/base stats and prices remain pinned assumptions, and are enumerated as inherited fields. No current shop or ranked legality, complete build, or release admission.",
]

def numeric(v):
    if type(v) not in (float, int) or not isfinite(v) or v < 0:
        raise ValueError("nonnegative finite reference value required")
    return v

def reviewed(result):
    if (result["source_state"] != "reviewed_snapshot" or result["documentary_target"] != REFERENCE_TARGET
            or result["runtime_activation_allowed"] or result["canonical_admission"]):
        raise ValueError("Core documentary inputs changed; review conditional adapter")
    return result

def owner_field(entity, field, raw_fields):
    candidates = [row for row in entity["owner_documentary"]
                  if row["scope"] == "standard_build_editor_candidate" and
                  (row["field"] == field or row["field"] in {"owner."+raw for raw in raw_fields})]
    if len(candidates) != 1:
        raise ValueError("ambiguous or missing owner field: " + entity["entity_id"] + "/" + field)
    row = candidates[0]
    if row["state"] not in ("preferred_documentary_with_history", "owner_documentary_only") or not all(
            o["raw_field"] in raw_fields for o in row["observations"]):
        raise ValueError("unsupported owner scope or semantics")
    return numeric(row["preferred_documentary_value"]), row

def context(spec):
    ref = reviewed(query("build", items=spec["pool"], patch=REFERENCE_TARGET))
    model = model_inputs()
    provenance = {}
    coefficients = {}
    for entity in ref["result"]["items"]:
        name = entity["name"]
        item = model["items"][name]
        fields = {"gold": {"kind":"inherited_7.3g", "value":item["gold"]}}
        fields.update({k: {"kind":"inherited_7.3g", "value":v} for k,v in item["stats"].items()})
        for key, field, raw in OWNER_FIELDS.get(name, ()):
            value, row = owner_field(entity, field, raw)
            converted = value * 100 if key in ("as", "lifesteal") else value
            if key == "gold":
                if int(converted) != converted or converted <= 0:
                    raise ValueError("nonpositive or fractional gold")
                item["gold"] = int(converted)
            else:
                if key not in item["stats"]:
                    raise ValueError("owner field outside inherited stat mapping")
                item["stats"][key] = converted
            fields[key] = {"kind":"owner_documentary_7.3h", "value":converted,
                           "source_value":value, "field":row["field"],
                           "capture_ids":sorted({o["capture_id"] for o in row["observations"]}),
                           "different_historical_claim_ids":row["different_historical_claim_ids"]}
        provenance[name] = fields
        if name in HISTORICAL:
            claim_id, expected_entity = HISTORICAL[name]
            claims = [r for r in entity["historical_or_other_scope"] + entity["exact_records"] if r["id"] == claim_id]
            if len(claims) != 1:
                raise ValueError("missing historical on-hit claim")
            row = claims[0]
            if (row["entity_id"], row["field"], row["unit"], row["patch"], row["mode"], row["region"], row["source_id"]) != (
                    expected_entity, "effect.on_hit_magic_damage", "damage", "7.3", "standard_balance", "global", "riot_global"):
                raise ValueError("historical claim scope mismatch")
            coefficients[name] = {"kind":"historical_publisher_7.3", "value":numeric(row["value"]), "claim":row}
        if name == BORK:
            formula_result = reviewed(query("formula", formula_id="bork_raw_on_hit_melee", inputs=[0]))
            if formula_result["source_blobs"] != ref["source_blobs"] or formula_result["helper_blobs"] != ref["helper_blobs"]:
                raise ValueError("Core changed between reference reads")
            formula = formula_result["result"]["formula"]
            if formula["entity_id"] != entity["entity_id"] or formula["operation"] != "bounded_hit" or formula["fields"] != [
                    "effect.target_current_health_ratio_melee", "effect.on_hit_minimum", "effect.on_hit_monster_cap"]:
                raise ValueError("BORK formula semantics changed")
            values = [numeric(p["value"]) for p in formula["parameters"]]
            if len(values) != 3 or values[0] > 1:
                raise ValueError("BORK parameters")
            coefficients[name] = {"kind":"owner_documentary_7.3h", "values":values, "formula":formula}
    return model, provenance, coefficients, ref

def proc_configs(coefficients, policy):
    output = {}
    for name, row in sorted(coefficients.items()):
        proc = {"name":"core_reference:"+name, "trigger":policy["trigger"], "damage":{}}
        if name == BORK:
            ratio, minimum, cap = row["values"]
            proc.update(current_hp_ratio=ratio, minimum=minimum, monster_cap=cap, hp_sample=policy["hp_sample"])
        else:
            proc["damage"]["magic"] = row["value"]
        output[name] = proc
    return output

def optimize_core(spec):
    spec = request(spec)
    model, provenance, coefficients, ref = context(spec)
    branches = {}
    for name, policy in POLICIES.items():
        report = _optimize(spec, model, proc_configs(coefficients, policy))
        report.update(status="mixed_version_conditional_projection", limitations=LIMITS.copy(),
                      policy=policy.copy(), reference_target=REFERENCE_TARGET, model_patch=R2_MODEL_PATCH)
        branches[name] = report
    return {"schema":1, "status":"mixed_version_conditional_research_only", "game":"Wild Rift",
            "model_patch":R2_MODEL_PATCH, "reference_target":REFERENCE_TARGET, "client_verified":False,
            "runtime_activation_allowed":False, "release_admitted":False, "canonical_admission":False,
            "input_sha256":digest(spec), "source_blobs":ref["source_blobs"], "helper_blobs":ref["helper_blobs"],
            "static_field_provenance":provenance, "conditional_coefficients":coefficients,
            "branches":branches, "limitations":LIMITS.copy()}
