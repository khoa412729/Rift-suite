"""Strict development-only Wild Rift standard 5v5 item reference projection.

The underlying historical ledger is preserved. No fallback to unreviewed
claims, other patches, maps, modes, or consumer runtime.
"""
import argparse
import json
import re
import math
from tools.check_research_batch import load

def select(records, receipt, entity, patch, field=None, map_id="summoners_rift", mode="standard_balance"):
    if map_id != "summoners_rift" or mode != "standard_balance":
        raise ValueError("standard Summoner's Rift only")
    if not patch or patch == "unknown":
        raise ValueError("explicit historical patch required")
    if entity not in receipt["catalog_ids"]:
        raise ValueError("unreviewed catalog identity")
    aliases = receipt["aliases"]
    matched = []
    for r in records:
        if r["domain"] != "item" or aliases.get(r["entity_id"], r["entity_id"]) != entity:
            continue
        review = receipt["reviewed_claims"].get(r["id"])
        if not review or r["patch"] != patch or (field is not None and r["field"] != field):
            continue
        if r["mode"] != "standard_balance" or r["region"] != "global" or r["source_id"] != "riot_global":
            continue
        if review["map"] != map_id or any(review[k] != r[k] for k in ("entity_id", "patch", "field", "source_locator")):
            continue
        if r["value"] is None:
            continue
        matched.append({"record": r, "review": review})
    return {"entity_id": entity, "patch": patch, "map": map_id, "mode": mode,
            "records": matched, "canonical_value": None, "current_shop_legal": None,
            "runtime_activation_allowed": False}


def select_many(records, receipt, queries):
    """Read-only batch using the same exact-scope selector and one ledger pass.

    Each query is a dict of select() keyword arguments. Preserve input order,
    duplicate queries, record order and all existing rejection semantics.
    No persistent cache, source mutation or cross-patch inference.
    """
    from collections import defaultdict
    index = defaultdict(list)
    visits = 0
    for row in records:
        visits += 1
        if row["domain"] == "item":
            entity = receipt["aliases"].get(row["entity_id"], row["entity_id"])
            index[(entity, row["patch"])].append(row)
    results = []
    candidate_visits = 0
    for query in queries:
        subset = index.get((query["entity"], query["patch"]), ())
        candidate_visits += len(subset)
        results.append(select(subset, receipt, **query))
    return {"results": results, "metrics": {
        "queries": len(results), "ledger_rows_indexed": visits,
        "candidate_rows_examined": candidate_visits,
        "batch_record_visits": visits + candidate_visits,
        "repeated_scan_record_visits": visits * len(results),
    }}


def catalog_batch(records, receipt, patch, field=None):
    """Full strict receipt catalog, not the verified live shop.

    Compact output contains only claim pointers and explicit unknowns.
    """
    queries = [{"entity": entity, "patch": patch, "field": field}
               for entity in sorted(receipt["catalog_ids"])]
    batch = select_many(records, receipt, queries)
    rows = [{"entity_id": result["entity_id"],
             "claim_ids": [hit["record"]["id"] for hit in result["records"]],
             "canonical_value": None, "current_shop_legal": None}
            for result in batch["results"]]
    return {"patch": patch, "field": field, "map": "summoners_rift",
            "mode": "standard_balance", "catalog_kind": "historical_receipt_catalog",
            "rows": rows, "metrics": batch["metrics"],
            "runtime_activation_allowed": False}


def current_receipt(demand):
    base = demand["item_rift_scope"]
    follow = demand["item_rift_scope_followup"]
    return {**base, "reviewed_claims": {**base["reviewed_claims"], **follow["reviewed_claims"]}}

def patch_order(patch):
    m = re.fullmatch(r"(\d+)\.(\d+)([a-z]?)", patch)
    if not m:
        raise ValueError("explicit numbered patch required")
    return int(m[1])*10000 + int(m[2])*100 + (ord(m[3])-96 if m[3] else 0)


def _comparison_value(value):
    # Only the exact unqualified AP variable token is normalized. Never conflate bonus AP with AP.
    if isinstance(value, dict):
        return {k: ("ability_power" if k == "variable" and v == "ap" else _comparison_value(v)) for k,v in value.items()}
    if isinstance(value, list):
        return [_comparison_value(v) for v in value]
    return value


def latest_field_candidates(records, receipt, target="7.3h"):
    """Read-only evidence navigation; never claim historical data is current."""
    groups = {}
    for r in records:
        entity = receipt["aliases"].get(r["entity_id"], r["entity_id"])
        v = receipt["reviewed_claims"].get(r["id"])
        if (not v or entity not in receipt["catalog_ids"] or r["domain"] != "item"
            or r["mode"] != "standard_balance" or r["region"] != "global"
            or r["source_id"] != "riot_global" or r["value"] is None
            or r["field"] == "effect.rule" or v["map"] != "summoners_rift"
            or any(v[k] != r[k] for k in ("entity_id", "patch", "field", "source_locator"))):
            continue
        try:
            if patch_order(r["patch"]) > patch_order(target):
                continue
        except ValueError:
            continue
        groups.setdefault((entity, r["field"], v["variant"]), []).append(r)
    out = []
    for (entity, field, variant), history in sorted(groups.items(), key=lambda x: repr(x[0])):
        latest = max(patch_order(r["patch"]) for r in history)
        top = [r for r in history if patch_order(r["patch"]) == latest]
        conflict = len({json.dumps([_comparison_value(r["value"]),r["unit"]],sort_keys=True) for r in top}) > 1
        out.append({"entity_id":entity,"field":field,"variant":variant,
                    "source_patch":top[0]["patch"],
                    "status":"conflict" if conflict else ("exact_patch_reference" if top[0]["patch"] == target else "historical_candidate"),
                    "claim_ids":[r["id"] for r in top],
                    "history_claim_ids":[r["id"] for r in history],
                    "canonical_value":None,"current_shop_legal":None})
    return out


def evaluate_reference(key, **inputs):
    """Bounded source arithmetic only, not a combat simulator or live gameplay fact."""
    specs = {
        "bork_melee": ("target_current_health","monster"),
        "luden": ("ap","secondary_count"),
        "dusk_and_dawn": ("base_ad","ap","bonus_health"),
        "fimbulwinter": ("max_mana","multiple","ranged"),
        "sunfire": ("bonus_health","monster"),
        "guinsoo": ("stacks",),
        "bloodletter": ("stacks",),
        "unending_despair": ("max_health","damage_dealt"),
        "collector": ("previous_executions","target_remaining_ratio"),
        "kraken": ("level_base","target_missing_health_ratio","ranged"),
        "mejai": ("stacks",),
        "experimental_hexplate": ("ranged",),
    }
    if key not in specs or set(inputs) != set(specs[key]):
        raise ValueError("unknown formula or incorrect input set")
    for name, value in inputs.items():
        if name in ("monster","multiple","ranged"):
            if type(value) is not bool:
                raise ValueError("boolean flag required")
        elif type(value) not in (int,float) or not math.isfinite(value) or value < 0:
            raise ValueError("finite nonnegative number required")
    x = inputs
    if key == "bork_melee":
        raw = max(15, .09*x["target_current_health"])
        result = {"raw_physical":min(raw,100) if x["monster"] else raw}
    elif key == "luden":
        n = x["secondary_count"]
        if type(n) is not int or not 0 <= n <= 5:
            raise ValueError("secondary count 0..5")
        first = 80 + .09*x["ap"]
        result = {"primary_magic":first+(5-n)*(22.5+.014*x["ap"]), "secondary_magic_each":first}
    elif key == "dusk_and_dawn":
        result = {"raw_magic":.75*x["base_ad"]+.1*x["ap"],"raw_heal":.1*x["ap"]+.03*x["bonus_health"],"additional_on_hit":1}
    elif key == "fimbulwinter":
        result = {"raw_shield":(120+.045*x["max_mana"])*(1.8 if x["multiple"] else 1)*(.5 if x["ranged"] else 1)}
    elif key == "sunfire":
        result = {"raw_magic_per_tick":(20+.015*x["bonus_health"])*(1.3 if x["monster"] else 1)}
    elif key in ("guinsoo","bloodletter"):
        n = x["stacks"]
        if type(n) is not int or not 0 <= n <= 4:
            raise ValueError("stack count 0..4")
        result = {"item_attack_speed_ratio":.25+.08*n,"raw_magic_on_hit":30} if key == "guinsoo" else {"target_mr_reduction_ratio":.075*n}
    elif key == "collector":
        n = x["previous_executions"]
        ratio = x["target_remaining_ratio"]
        if type(n) is not int or not 0 <= ratio <= 1:
            raise ValueError("integer executions and health ratio 0..1 required")
        threshold = .05+.001*n
        result = {"threshold":threshold,"below_threshold":ratio < threshold}
    elif key == "kraken":
        low, high = (120,168) if x["ranged"] else (150,210)
        if not low <= x["level_base"] <= high or not 0 <= x["target_missing_health_ratio"] <= 1:
            raise ValueError("published level base bounds and health ratio 0..1 required")
        result = {"raw_physical":x["level_base"]*(1+.75*x["target_missing_health_ratio"])}
    elif key == "mejai":
        n = x["stacks"]
        if type(n) is not int or not 0 <= n <= 30:
            raise ValueError("Glory stacks 0..30")
        result = {"stack_ap":5*n,"movement_speed_ratio":.1 if n >= 10 else 0}
    elif key == "experimental_hexplate":
        result = {"overdrive_as":.2 if x["ranged"] else .4,"overdrive_ms":.1 if x["ranged"] else .2}
    else:
        result = {"raw_magic":.03*x["max_health"],"raw_heal":2.5*x["damage_dealt"]}
    return {"reference_key":key,"result":result,"current_gameplay_verified":False,"runtime_activation_allowed":False}


def historical_purchase_conflicts(demand, entities, patch):
    """Only the explicit historical 7.0 rule. Not a current purchase oracle."""
    if patch != "7.0":
        return {"conflicts":None,"current_shop_legal":None}
    families = demand["item_rift_scope_followup"]["interaction_resolution_7_3h"]["historical_purchase_family_reference"]
    chosen = set(entities)
    # Evolution pairs are the same purchase lineage, not two distinct members.
    for old, new in (("manamune","muramana"),("archangel-s-staff","seraph-s-embrace"),("winter-s-approach","fimbulwinter")):
        if "item:"+new in chosen:
            chosen.discard("item:"+new)
            chosen.add("item:"+old)
    conflicts = []
    for f in families:
        hits = sorted(chosen.intersection(f["historical_members"]))
        if len(hits)>1:
            conflicts.append({"family":f["family"],"members":hits})
    return {"conflicts":conflicts,"current_shop_legal":None}



# Exact-scope arithmetic expansion. Reuse the strict reviewed ledger; no new
# coefficient database, no implicit patch carry-forward or runtime integration.
def quantitative_catalog(records, demand):
    receipt = current_receipt(demand)
    follow = demand["item_rift_scope_followup"]
    groups = {}
    for r in records:
        entity = receipt["aliases"].get(r["entity_id"], r["entity_id"])
        review = receipt["reviewed_claims"].get(r["id"])
        if (not review or entity not in receipt["catalog_ids"] or r["domain"] != "item"
            or r["mode"] != "standard_balance" or r["region"] != "global"
            or r["source_id"] != "riot_global" or r["value"] is None
            or not r["field"].startswith("effect.") or r["field"] in ("effect.rule", "effect.purchase_exclusivity")
            or review["map"] != "summoners_rift"
            or any(review[k] != r[k] for k in ("entity_id", "patch", "field", "source_locator"))):
            continue
        key = (entity, r["patch"], review["variant"], r["field"])
        groups.setdefault(key, []).append(r)
    fields = {}
    for key, rs in groups.items():
        values = {json.dumps([_comparison_value(r["value"]), r["unit"]], sort_keys=True) for r in rs}
        value = _comparison_value(rs[0]["value"])
        unit = rs[0]["unit"]
        if len(values) != 1:
            kind, value = "conflict", None
        elif unit == "formula":
            kind = ("ambiguous_formula" if any(t["variable"] == "publisher_attack_damage_unspecified"
                    for t in value["terms"]) else "linear_formula")
        elif isinstance(value, list):
            kind = "bounds_only"
        else:
            kind = "scalar_parameter"
        fields[key] = {"kind": kind, "value": value, "unit": unit,
                       "claim_ids": sorted(r["id"] for r in rs),
                       "source_locators": sorted({r["source_locator"] for r in rs})}
    completion = follow["completion_7_3h"]
    items = []
    for row in follow["catalog_candidates"]:
        entity = row["entity_id"]
        keys = sorted((k for k in fields if k[0] == entity), key=repr)
        legacy = [r["key"] for r in completion["formula_references"] if r["entity_id"] == entity]
        staged = [r for r in completion["additional_publisher_references"]
                  if r["entity_id"] == entity and r["condition"] != "base-stat change only"]
        composites = [k for k, spec in COMBAT_REFERENCES.items() if spec[0] == entity]
        items.append({"entity_id": entity, "field_keys": keys, "legacy_keys": legacy,
                      "composite_keys": composites, "staged_references": staged,
                      "disposition": ("reviewed_quantitative_reference" if keys else
                                      "staged_or_legacy_reference" if staged or legacy else
                                      "no_reviewed_quantitative_effect"),
                      "current_shop_legal": None, "current_complete_formula": None})
    return {"fields": fields, "items": items, "runtime_activation_allowed": False}


def _number(value):
    if type(value) not in (int, float) or not math.isfinite(value) or value < 0:
        raise ValueError("finite nonnegative number required")
    return value


def bounded(value, bounds):
    _number(value)
    if not bounds[0] <= value <= bounds[1]:
        raise ValueError("outside published bounds")
    return value


def linear(formula, inputs):
    terms = formula["terms"]
    variables = {t["variable"] for t in terms}
    if "publisher_attack_damage_unspecified" in variables or set(inputs) != variables:
        raise ValueError("ambiguous or incorrect formula inputs")
    result = formula["base"] + sum(t["coefficient"] * _number(inputs[t["variable"]]) for t in terms)
    if not math.isfinite(result):
        raise ValueError("nonfinite arithmetic result")
    return result


def _lookup(catalog, entity, patch, variant, field):
    key = (entity, patch, variant, field)
    if key not in catalog["fields"]:
        raise ValueError("no exact reviewed field; no historical fallback")
    row = catalog["fields"][key]
    if row["kind"] == "conflict":
        raise ValueError("conflicting exact-scope values")
    return row


def evaluate_effect_reference(catalog, entity, patch, variant, field, **inputs):
    """Evaluate an exact typed formula or return its scalar/bounds evidence."""
    row = _lookup(catalog, entity, patch, variant, field)
    if row["kind"] == "ambiguous_formula":
        raise ValueError("source variable semantics unresolved")
    if row["kind"] == "linear_formula":
        result = linear(row["value"], inputs)
    else:
        if inputs:
            raise ValueError("scalar/bounds is evidence, not an executable scaling rule")
        result = row["value"]
    return {**row, "entity_id": entity, "patch": patch, "variant": variant,
            "field": field, "result": result, "current_gameplay_verified": False,
            "runtime_activation_allowed": False}


# Each composite is bound to exact reviewed fields at a single patch and variant.
# Lambdas compute isolated values, not event ordering or full combat simulation.
COMBAT_REFERENCES = {
    "bork_7_3_melee": ("item:blade-of-the-ruined-king", "7.3", None, ["effect.target_current_health_ratio_melee","effect.on_hit_minimum","effect.on_hit_monster_cap"], {"target_current_health":"number","monster":"bool"}, lambda c, x: min(max(c[1], c[0]*x['target_current_health']), c[2]) if x['monster'] else max(c[1], c[0]*x['target_current_health']), "raw_physical", "Historical per eligible on-hit, not attack count."),
    "bork_7_3_ranged": ("item:blade-of-the-ruined-king", "7.3", None, ["effect.target_current_health_ratio_ranged","effect.on_hit_minimum","effect.on_hit_monster_cap"], {"target_current_health":"number","monster":"bool"}, lambda c, x: min(max(c[1], c[0]*x['target_current_health']), c[2]) if x['monster'] else max(c[1], c[0]*x['target_current_health']), "raw_physical", "Historical ranged only; no 7.3h inference."),
    "bork_7_3h_coefficient": ("item:blade-of-the-ruined-king", "7.3h", None, ["effect.target_current_health_ratio_melee"], {"target_current_health":"number"}, lambda c, x: c[0]*x['target_current_health'], "raw_scaling_term", "Direct patch delta only; floor/cap not restated."),
    "guinsoo_stack_bonus": ("item:guinsoo-s-rageblade", "7.3", None, ["effect.attack_speed_per_stack","effect.max_stacks"], {"stacks":"count"}, lambda c, x: c[0]*min(c[1],x['stacks']), "attack_speed_ratio", "Bonus only; not total attack speed."),
    "terminus_dark_pen": ("item:terminus", "7.3", None, ["effect.penetration_per_stack","effect.max_stacks"], {"stacks":"count"}, lambda c, x: c[0]*min(c[1],x['stacks']), "personal_penetration_ratio", "Separate from target reduction; dark stacks only."),
    "phantom_dancer_stack_as": ("item:phantom-dancer", "7.3", None, ["effect.attack_speed_per_stack","effect.max_stacks"], {"stacks":"count"}, lambda c, x: c[0]*min(c[1],x['stacks']), "attack_speed_ratio", "Eligible champion attacks only; not proc scheduling."),
    "runaan_bolt": ("item:runaan-s-hurricane", "7.3", None, ["effect.bolt_damage_ratio","effect.bolt_targets"], {"attack_damage_basis":"number","eligible_secondary_targets":"count"}, lambda c, x: c[0]*x['attack_damage_basis']*min(c[1],x['eligible_secondary_targets']), "aggregate_raw_bolt_damage", "Caller supplies published damage basis; no on-hit propagation inferred."),
    "yun_tal_crit": ("item:yun-tal-wildarrows", "7.3", None, ["effect.crit_per_attack_melee","effect.crit_per_attack_ranged","effect.crit_stack_cap"], {"eligible_attacks":"count","ranged":"bool"}, lambda c, x: min(c[2],c[1 if x['ranged'] else 0]*x['eligible_attacks']), "permanent_crit_ratio", "Only qualifying attacks; not extra on-hit."),
    "rod_health_stack": ("item:rod-of-ages", "7.3f", None, ["effect.health_per_stack"], {"stacks":"count"}, lambda c, x: c[0]*x['stacks'], "health_scaling_term", "Caller supplies legal stack count; cap not restated."),
    "rod_mana_stack": ("item:rod-of-ages", "7.3f", None, ["effect.mana_per_stack"], {"stacks":"count"}, lambda c, x: c[0]*x['stacks'], "mana_scaling_term", "Caller supplies legal stack count; cap not restated."),
    "rod_mana_refund": ("item:rod-of-ages", "7.3f", None, ["effect.mana_refund_ratio"], {"eligible_mana_spent":"number"}, lambda c, x: c[0]*x['eligible_mana_spent'], "mana_refund", "Eligible expenditure supplied."),
    "lich_bane_ap_term": ("item:lich-bane", "7.3f", None, ["effect.spellblade_ap_ratio"], {"ability_power":"number"}, lambda c, x: c[0]*x['ability_power'], "raw_ap_scaling_term", "Not full Spellblade damage."),
    "whispering_mana": ("item:whispering-circlet", "7.3", None, ["effect.mana_per_stack","effect.mana_stack_cap"], {"eligible_triggers":"count"}, lambda c, x: min(c[1],c[0]*x['eligible_triggers']), "bonus_mana", "Window and upgrade handled separately."),
    "diadem_heal": ("item:diadem-of-songs", "7.3", None, ["effect.diadem_heal_max_mana_ratio"], {"max_mana":"number"}, lambda c, x: c[0]*x['max_mana'], "raw_heal_per_tick", "Already eligible recipient and combat window."),
    "warmog_health_threshold": ("item:warmog-s-armor", "7.3b", None, ["effect.trigger_health_threshold"], {"threshold_health_basis":"number"}, lambda c, x: x['threshold_health_basis'] - c[0], "health_minus_published_threshold", "Caller supplies health basis; equality and regeneration eligibility not established."),
    "gargoyle_shield": ("item:gargoyle-stoneplate", "7.2", None, ["effect.shield_base","effect.shield_bonus_health_ratio"], {"bonus_health":"number"}, lambda c, x: c[0]+c[1]*x['bonus_health'], "raw_shield", "Before shield modifiers."),
    "redemption_enemy_damage": ("item:redemption", "7.2", "active_rift", ["effect.target_max_health_true_damage_ratio"], {"target_max_health":"number"}, lambda c, x: c[0]*x['target_max_health'], "raw_true_damage", "Active form only; periodic 7.0 is separate."),
    "locket_repeat_shield": ("item:locket-of-the-iron-solari", "7.2", None, ["effect.shield_range","effect.repeat_shield_multiplier"], {"level_shield":"number","repeat_within_window":"bool"}, lambda c, x: bounded(x['level_shield'],c[0])*(c[1] if x['repeat_within_window'] else 1), "raw_shield", "Per recipient; level base supplied, no interpolation."),
    "goredrinker_damage": ("item:goredrinker", "7.2", None, ["effect.active_damage_total_ad_ratio"], {"total_ad":"number"}, lambda c, x: c[0]*x['total_ad'], "raw_physical_per_target", "One eligible target."),
    "goredrinker_heal": ("item:goredrinker", "7.2", None, ["effect.heal_total_ad_ratio","effect.heal_missing_health_ratio"], {"total_ad":"number","missing_health":"number","eligible_targets":"count"}, lambda c, x: (c[0]*x['total_ad']+c[1]*x['missing_health'])*x['eligible_targets'], "raw_heal_snapshot_candidate", "Caller supplies one shared missing-health snapshot; sequential heal order not established."),
    "galeforce_total_damage": ("item:galeforce", "7.2", None, ["effect.active_damage_base_range","effect.active_damage_bonus_ad_ratio"], {"level_damage":"number","bonus_ad":"number"}, lambda c, x: bounded(x['level_damage'],c[0])+c[1]*x['bonus_ad'], "aggregate_raw_physical", "Total across missiles; no extra x3."),
    "steelcaps_attack_reduction": ("item:plated-steelcaps", "7.2", None, ["effect.champion_attack_damage_reduction"], {"eligible_attack_damage":"number"}, lambda c, x: x['eligible_attack_damage']*(1-c[0]), "damage_after_isolated_modifier", "Not damage mitigation pipeline."),
    "armored_attack_reduction": ("item:armored-advance", "7.2", None, ["effect.champion_attack_damage_reduction"], {"eligible_attack_damage":"number"}, lambda c, x: x['eligible_attack_damage']*(1-c[0]), "damage_after_isolated_modifier", "Only eligible champion attack damage."),
    "chainlaced_shield": ("item:chainlaced-crushers", "7.2", None, ["effect.shield_range","effect.shield_max_health_ratio"], {"level_shield":"number","max_health":"number"}, lambda c, x: bounded(x['level_shield'],c[0])+c[1]*x['max_health'], "raw_magic_shield", "Caller supplies level shield within source bounds."),
    "armored_shield": ("item:armored-advance", "7.2", None, ["effect.shield_range","effect.shield_max_health_ratio"], {"level_shield":"number","max_health":"number"}, lambda c, x: bounded(x['level_shield'],c[0])+c[1]*x['max_health'], "raw_shield", "No shield stacking assumed."),
    "gluttonous_omnivamp": ("item:gluttonous-greaves", "7.2", None, ["effect.takedown_omnivamp_per_stack","effect.omnivamp_cap"], {"eligible_takedowns":"count","base_omnivamp":"ratio"}, lambda c, x: min(c[1],x['base_omnivamp']+c[0]*x['eligible_takedowns']), "item_omnivamp_ratio", "Base supplied; no total vamp or AoE multiplier."),
    "immortal_treads_damage": ("item:immortal-treads", "7.2", None, ["effect.health_threshold_ratio","effect.damage_amp"], {"health_ratio":"ratio","eligible_damage":"number"}, lambda c, x: x['eligible_damage']*(1+c[1]) if x['health_ratio']>c[0] else (x['eligible_damage'] if x['health_ratio']<c[0] else None), "isolated_damage_at_threshold", "Equality unspecified; null at boundary."),
    "immortal_treads_heal_shield": ("item:immortal-treads", "7.2", None, ["effect.health_threshold_ratio","effect.heal_shield_amp"], {"health_ratio":"ratio","raw_heal_or_shield":"number"}, lambda c, x: x['raw_heal_or_shield']*(1+c[1]) if x['health_ratio']<c[0] else (x['raw_heal_or_shield'] if x['health_ratio']>c[0] else None), "isolated_heal_or_shield_at_threshold", "Equality unspecified; null at boundary."),
    "seraph_awe": ("item:seraph-s-embrace", "7.2", None, ["effect.ap_max_mana_ratio"], {"max_mana":"number"}, lambda c, x: c[0]*x['max_mana'], "bonus_ap", "Separate from Deathcap amplification."),
    "seraph_lifeline": ("item:seraph-s-embrace", "7.2", None, ["effect.shield_max_mana_ratio"], {"max_mana":"number"}, lambda c, x: c[0]*x['max_mana'], "raw_shield_scaling_term", "Trigger and other shield terms not inferred."),
    "deathcap_ap": ("item:rabadon-s-deathcap", "7.2", None, ["effect.ap_amp_ratio"], {"eligible_ap_before_modifier":"number"}, lambda c, x: x['eligible_ap_before_modifier']*(1+c[0]), "ap_after_isolated_modifier", "No AP dependency ordering inferred."),
    "mandate_amp": ("item:imperial-mandate", "7.3", None, ["effect.damage_amp"], {"eligible_damage":"number"}, lambda c, x: x['eligible_damage']*(1+c[0]), "damage_after_isolated_modifier", "Mark active; stacking/order unknown."),
    "harmonic_chain_heal": ("item:harmonic-echo", "7.3", None, ["effect.chain_heal_ratio"], {"original_heal":"number"}, lambda c, x: c[0]*x['original_heal'], "chain_heal", "Source-stage original heal supplied; recipient eligibility separate."),
    "harmonic_chain_shield": ("item:harmonic-echo", "7.3", None, ["effect.chain_shield_ratio"], {"original_shield":"number"}, lambda c, x: c[0]*x['original_shield'], "chain_shield", "Not an assumed second shield stacking policy."),
    "abyssal_magic_amp": ("item:abyssal-mask", "7.3", None, ["effect.magic_damage_taken_amp"], {"eligible_magic_damage":"number"}, lambda c, x: x['eligible_magic_damage']*(1+c[0]), "damage_after_isolated_modifier", "Aura eligibility supplied; no resistance-order assumption."),
    "manamune_mana_ad": ("item:manamune", "7.3", None, ["effect.ad_max_mana_ratio"], {"max_mana":"number"}, lambda c, x: c[0]*x['max_mana'], "bonus_ad", "Raw stat contribution."),
    "manamune_charge": ("item:manamune", "7.3", None, ["effect.mana_per_stack","effect.mana_stack_cap"], {"eligible_triggers":"count"}, lambda c, x: min(c[1],c[0]*x['eligible_triggers']), "bonus_mana", "No trigger scheduling or upgrade inferred."),
    "muramana_attack": ("item:muramana", "7.3", None, ["effect.on_hit_max_mana_ratio"], {"max_mana":"number"}, lambda c, x: c[0]*x['max_mana'], "raw_physical_on_hit", "Separate from damaging ability and attack event."),
    "muramana_ability": ("item:muramana", "7.3", None, ["effect.ability_max_mana_ratio_melee","effect.ability_max_mana_ratio_ranged"], {"max_mana":"number","ranged":"bool"}, lambda c, x: c[1 if x['ranged'] else 0]*x['max_mana'], "raw_physical_ability", "Repeat/empowered attack eligibility unresolved."),
    "helia_storage": ("item:echoes-of-helia", "7.3", None, ["effect.damage_storage_ratio","effect.storage_cap_range"], {"existing_storage":"number","eligible_pre_mitigation_damage":"number","level_cap":"number"}, lambda c, x: min(bounded(x['level_cap'],c[1]),x['existing_storage']+c[0]*x['eligible_pre_mitigation_damage']), "stored_heal", "Not post-mitigation damage; consumption separate."),
    "cryptbloom_heal": ("item:cryptbloom", "7.2", None, ["effect.heal_base","effect.heal_ap_ratio"], {"ability_power":"number"}, lambda c, x: c[0]+c[1]*x['ability_power'], "raw_heal", "Qualifying takedown and target selection separate."),
    "horizon_amp": ("item:horizon-focus", "7.2", None, ["effect.damage_amp"], {"eligible_damage":"number"}, lambda c, x: x['eligible_damage']*(1+c[0]), "damage_after_isolated_modifier", "No stacking with other damage amplifiers assumed."),
    "hollow_immolate": ("item:hollow-radiance", "7.0", None, ["effect.immolate_damage_base_range","effect.immolate_bonus_health_ratio","effect.immolate_monster_multiplier","effect.immolate_minion_multiplier"], {"level_damage":"number","bonus_health":"number","target":"target"}, lambda c, x: (bounded(x['level_damage'],c[0])+c[1]*x['bonus_health'])*({'champion':1,'monster':c[2],'minion':c[3]}[x['target']]), "raw_magic_per_tick", "Separate from Desolate kill effect."),
    "kaenic_shield_6_0": ("item:kaenic-rookern", "6.0", None, ["effect.shield_range","effect.shield_max_health_ratio"], {"level_shield":"number","max_health":"number"}, lambda c, x: bounded(x['level_shield'],c[0])+c[1]*x['max_health'], "raw_magic_shield", "Historical recharge not combined with later patch."),
    "kaenic_shield_7_2c": ("item:kaenic-rookern", "7.2c", None, ["effect.shield_range","effect.shield_max_health_ratio"], {"level_shield":"number","max_health":"number"}, lambda c, x: bounded(x['level_shield'],c[0])+c[1]*x['max_health'], "raw_magic_shield", "No interpolation or current recharge inferred."),
    "stridebreaker_damage": ("item:stridebreaker", "7.2", None, ["effect.active_damage_total_ad_ratio"], {"total_ad":"number"}, lambda c, x: c[0]*x['total_ad'], "raw_damage", "Eligible active hit only."),
    "mortal_reminder_heal": ("item:mortal-reminder", "7.3", None, ["effect.grievous_wounds_ratio"], {"eligible_heal":"number"}, lambda c, x: x['eligible_heal']*(1-c[0]), "heal_after_isolated_reduction", "Debuff already active; no stacking with other wounds inferred; not shield reduction."),
    "death_dance_deferred": ("item:death-s-dance", "7.3", None, ["effect.cauterize_melee_ratio","effect.cauterize_ranged_ratio"], {"eligible_damage_taken":"number","ranged":"bool"}, lambda c, x: x['eligible_damage_taken']*c[1 if x['ranged'] else 0], "deferred_damage", "Caller supplies eligible incoming damage stage; not a reduction."),
    "death_dance_defy": ("item:death-s-dance", "7.3", None, ["effect.defy_heal_bonus_ad_ratio"], {"bonus_ad":"number"}, lambda c, x: c[0]*x['bonus_ad'], "raw_heal", "Takedown eligibility and timing supplied separately."),
    "rapid_firecannon_range": ("item:rapid-firecannon", "7.3", None, ["effect.attack_range_ratio","effect.attack_range_cap"], {"eligible_attack_range":"number"}, lambda c, x: min(c[1],c[0]*x['eligible_attack_range']), "bonus_attack_range", "Not permanent range or targeting."),
    "sunfire_monster": ("item:sunfire-aegis", "7.3", None, ["effect.immolate_damage","effect.immolate_monster_multiplier"], {"bonus_health":"number"}, lambda c, x: linear(c[0], {'bonus_health':x['bonus_health']})*c[1], "raw_magic_per_tick", "Source formula and monster multiplier same patch."),
    "rocketbelt_multi": ("item:hextech-rocketbelt", "7.2", None, ["effect.active_damage","effect.additional_missile_multiplier","effect.missile_count"], {"ability_power":"number","same_target_hits":"count"}, lambda c, x: 0 if x['same_target_hits']==0 else linear(c[0], {'ability_power':x['ability_power']})*(1+c[1]*(bounded(x['same_target_hits'],[1,c[2]])-1)), "raw_magic_same_target", "Champion/monster only; not 7.3f carry-forward."),
    "seraph_deathcap_isolated": ("item:rabadon-s-deathcap", "7.2", None, ["effect.ap_amp_ratio"], {"eligible_ap_before_modifier":"number"}, lambda c, x: x['eligible_ap_before_modifier']*c[0], "bonus_ap_scaling_term", "Isolated gain, not a cross-item order rule."),
}


def evaluate_combat_reference(catalog, key, **inputs):
    if key not in COMBAT_REFERENCES:
        raise ValueError("unknown combat reference")
    entity, patch, variant, fields, types, operation, output, limitation = COMBAT_REFERENCES[key]
    if set(inputs) != set(types):
        raise ValueError("incorrect input set")
    for k, kind in types.items():
        v = inputs[k]
        if kind == "bool":
            if type(v) is not bool:
                raise ValueError("boolean required")
        elif kind == "target":
            if v not in ("champion", "minion", "monster"):
                raise ValueError("unsupported target")
        else:
            _number(v)
            if kind == "count" and type(v) is not int:
                raise ValueError("integer count required")
            if kind == "ratio":
                bounded(v, [0, 1])
    refs = [_lookup(catalog, entity, patch, variant, field) for field in fields]
    result = operation([r["value"] for r in refs], inputs)
    if result is not None and type(result) is not bool and not math.isfinite(result):
        raise ValueError("nonfinite arithmetic result")
    return {"reference_key": key, "entity_id": entity, "patch": patch, "variant": variant,
            "output": output, "result": result, "limitation": limitation,
            "claim_ids": sorted({cid for r in refs for cid in r["claim_ids"]}),
            "source_locators": sorted({url for r in refs for url in r["source_locators"]}),
            "current_gameplay_verified": False, "runtime_activation_allowed": False}


def combat_interaction_reference(catalog, key, **inputs):
    """Explicit conditional examples. Never assume a trigger or global order."""
    if key == "death_dance_heal_under_mortal_reminder":
        if set(inputs) != {"bonus_ad", "wounds_active"} or type(inputs["wounds_active"]) is not bool:
            raise ValueError("bonus AD and explicit wounds state required")
        raw = evaluate_combat_reference(catalog, "death_dance_defy", bonus_ad=inputs["bonus_ad"])
        reduced = evaluate_combat_reference(catalog, "mortal_reminder_heal", eligible_heal=raw["result"])
        result = {"raw_heal": raw["result"], "conditional_heal": reduced["result"] if inputs["wounds_active"] else raw["result"]}
        components = [raw, reduced]
        limitation = "Conditional arithmetic only: same-patch source ratios; wound timing, tick order and other modifiers not inferred."
    elif key == "death_dance_damage_partition":
        if set(inputs) != {"eligible_damage_taken", "ranged"}:
            raise ValueError("explicit damage stage and ranged flag required")
        deferred = evaluate_combat_reference(catalog, "death_dance_deferred", **inputs)
        result = {"immediate_component": inputs["eligible_damage_taken"]-deferred["result"],
                  "deferred_component": deferred["result"]}
        components = [deferred]
        limitation = "Conservation before subsequent effects; no shield, death, cleanse or tick timing assumption."
    elif key == "muramana_attack_vs_ability":
        if set(inputs) != {"max_mana", "ranged"}:
            raise ValueError("max mana and ranged flag required")
        attack = evaluate_combat_reference(catalog, "muramana_attack", max_mana=inputs["max_mana"])
        ability = evaluate_combat_reference(catalog, "muramana_ability", **inputs)
        result = {"attack_only": attack["result"], "ability_only": ability["result"],
                  "empowered_attack_combined": None, "additional_on_hit_eligibility": None}
        components = [attack, ability]
        limitation = "Do not sum event classes without explicit evidence of co-proc eligibility."
    elif key == "terminus_and_target_shred":
        if set(inputs) != {"stacks"}:
            raise ValueError("explicit dark stack count required")
        personal = evaluate_combat_reference(catalog, "terminus_dark_pen", **inputs)
        result = {"owner_penetration_ratio": personal["result"], "target_shred_ratio": None,
                  "effective_resistance": None}
        components = [personal]
        limitation = "Personal penetration is not target shred; no cross-item order or current purchase legality."
    else:
        raise ValueError("unreviewed interaction")
    return {"interaction": key, "result": result, "components": components,
            "limitation": limitation, "current_interaction_admitted": False,
            "runtime_activation_allowed": False}



# The second batch resolves numeric statements still stored as reviewed rule
# references, plus individually reviewed publisher deltas staged outside the ledger.
RULE_COMBAT_REFERENCES = {
    "frozen_heart_aura": ("item:frozen-heart", "7.3", None, "core-c2c3-7.3-frozen-heart-rule-20261209", "25%", {"eligible_attack_speed":"number"}, lambda x: x['eligible_attack_speed']*.75, "isolated_attack_speed", "Aura already applies; AS floor and modifier order unknown."),
    "nashor_gnaw": ("item:nashor-s-tooth", "7.3", None, "targeted-7.3-item-nashor-s-tooth-effect-rule-20261209", "0.20 bonus AP", {"bonus_ap":"number"}, lambda x: 15+.20*x['bonus_ap'], "raw_magic_on_hit", "Bonus AP specifically; eligible on-hit only."),
    "infinity_orb_threshold": ("item:infinity-orb", "7.3", None, "targeted-7.3-item-infinity-orb-effect-rule-20261209", "40%", {"target_health_ratio":"ratio"}, lambda x: None if x['target_health_ratio']==.4 else x['target_health_ratio']<.4, "below_announced_threshold", "Eligible damage classes and exact equality not stated."),
    "blackfire_burn_tick": ("item:blackfire-torch", "7.2", None, "family-7.2-item-blackfire-torch-effect-rule-20261209", "0.02 AP", {"ability_power":"number","monster":"bool"}, lambda x: (40 if x['monster'] else 20)+.02*x['ability_power'], "raw_magic_per_tick", "No tick count or refresh assumptions."),
    "blackfire_ap_bonus": ("item:blackfire-torch", "7.2", None, "family-7.2-item-blackfire-torch-effect-rule-20261209", "4% AP", {"eligible_affected_targets":"count"}, lambda x: .04*x['eligible_affected_targets'], "isolated_ap_amp_ratio", "Only source-qualified affected targets; no stacking law with Deathcap."),
    "liandry_madness": ("item:liandry-s-torment", "7.2", None, "family-7.2-item-liandry-s-torment-effect-rule-20261209", "2% damage per second", {"eligible_seconds":"count"}, lambda x: min(.06,.02*x['eligible_seconds']), "damage_amp_ratio", "Combat duration supplied; reset timing not inferred."),
    "liandry_torment_bounds": ("item:liandry-s-torment", "7.0", None, "wide4-7.0-item-liandry-s-torment-effect-rule-20261209", "0.6–3%", {"target_max_health":"number","published_ratio":"ratio"}, lambda x: bounded(x['published_ratio'],[.006,.03])*x['target_max_health'], "raw_magic_per_tick_candidate", "Caller supplies valid scaling coefficient, no interpolation."),
    "riftmaker_amp": ("item:riftmaker", "7.2", None, "family-7.2-item-riftmaker-effect-rule-20261209", "2% per second", {"eligible_seconds":"count"}, lambda x: min(.08,.02*x['eligible_seconds']), "damage_amp_ratio", "Combat stage already established."),
    "riftmaker_full_vamp": ("item:riftmaker", "7.2", None, "family-7.2-item-riftmaker-effect-rule-20261209", "10% melee or 6% ranged", {"ranged":"bool"}, lambda x: .06 if x['ranged'] else .10, "item_omnivamp_at_cap", "Only at cap; actual healing basis and AoE rules not inferred."),
    "riftmaker_health_ap": ("item:riftmaker", "7.2", None, "family-7.2-item-riftmaker-effect-rule-20261209", "2% bonus health", {"bonus_health":"number"}, lambda x: .02*x['bonus_health'], "bonus_ap", "Isolated conversion."),
    "divine_sunderer_heal": ("item:divine-sunderer", "6.0", None, "breadth-6.0-item-divine-sunderer-effect-rule-20261209", "6% max HP melee or 2.5% ranged", {"published_max_hp_basis":"number","ranged":"bool"}, lambda x: (.025 if x['ranged'] else .06)*x['published_max_hp_basis'], "raw_heal_scaling_term", "Source summary does not resolve owner vs target max HP basis."),
    "eclipse_shield": ("item:eclipse", "6.0", None, "breadth-6.0-item-eclipse-effect-rule-20261209", "35% bonus AD", {"bonus_ad":"number","ranged":"bool"}, lambda x: 70+.18*x['bonus_ad'] if x['ranged'] else 140+.35*x['bonus_ad'], "raw_shield", "Trigger and cooldown not inferred."),
    "chempunk_wounds": ("item:chempunk-chainsword", "4.4", None, "breadth-4.4-item-chempunk-chainsword-effect-rule-20261209", "50% Grievous Wounds", {"eligible_heal":"number"}, lambda x: .5*x['eligible_heal'], "heal_after_isolated_reduction", "Debuff active; duration not stated in source."),
    "navori_remaining_cd": ("item:navori-quickblades", "7.1b", None, "breadth2-7.1b-item-navori-quickblades-effect-rule-20261209", "15%", {"remaining_basic_ability_cd":"number"}, lambda x: .85*x['remaining_basic_ability_cd'], "remaining_cd_after_one_attack", "One eligible basic attack; no item cooldown or time advancement."),
    "bloodmail_bonus_ad": ("item:overlord-s-bloodmail", "7.0d", None, "breadth2-7.0d-item-overlord-s-bloodmail-effect-rule-20261209", "2.5% bonus health", {"bonus_health":"number"}, lambda x: .025*x['bonus_health'], "bonus_ad", "Tyranny only; no AD amplification order."),
    "bloodmail_retribution_cap": ("item:overlord-s-bloodmail", "7.0d", None, "breadth2-7.0d-item-overlord-s-bloodmail-effect-rule-20261209", "9% increased AD", {"health_ratio":"ratio","eligible_ad":"number"}, lambda x: .09*x['eligible_ad'] if x['health_ratio']<.3 else None, "bonus_ad_at_documented_cap", "Below 30% only; exact scaling curve elsewhere unknown."),
    "haunting_guise_amp": ("item:haunting-guise", "7.2", None, "breadth2-7.2-item-haunting-guise-effect-rule-20261209", "2% per second", {"eligible_seconds":"count"}, lambda x: min(.06,.02*x['eligible_seconds']), "damage_amp_ratio", "No simultaneous component/upgraded item stack assumption."),
    "executioner_wounds": ("item:executioner-s-calling", "2.4", None, "breadth2-2.4-item-executioner-s-calling-effect-rule-20261209", "40% healing reduction", {"eligible_heal":"number"}, lambda x: .6*x['eligible_heal'], "heal_after_isolated_reduction", "Historical active debuff only."),
    "morello_2_4_wounds": ("item:morellonomicon", "2.4", None, "breadth2-2.4-item-morellonomicon-effect-rule-20261209", "60% under health threshold", {"eligible_heal":"number","target_health_ratio":"ratio"}, lambda x: x['eligible_heal']*(.4 if x['target_health_ratio']<.5 else .6), "heal_after_isolated_reduction", "Historical stronger reduction below threshold only."),
    "morello_4_4_wounds": ("item:morellonomicon", "4.4", None, "breadth2-4.4-item-morellonomicon-effect-rule-20261209", "50% healing reduction", {"eligible_heal":"number"}, lambda x: .5*x['eligible_heal'], "heal_after_isolated_reduction", "Historical active debuff only."),
    "oblivion_orb_wounds": ("item:oblivion-orb", "2.4", None, "breadth2-2.4-item-oblivion-orb-effect-rule-20261209", "40% healing reduction", {"eligible_heal":"number"}, lambda x: .6*x['eligible_heal'], "heal_after_isolated_reduction", "Historical active debuff only."),
    "recurve_reinforced": ("item:recurve-bow", "4.4", None, "target6-4.4-item-recurve-bow-effect-rule-20261209", "15 physical", {"eligible_hits":"count"}, lambda x: 15*x['eligible_hits'], "raw_physical", "Historical eligible on-hit count supplied; no attack duplication inferred."),
    "randuin_charge": ("item:randuin-s-omen", "4.4b", None, "wide5-4.4b-item-randuin-s-omen-effect-rule-20261209", "25% for melee and 18% for ranged", {"eligible_pre_mitigation_damage":"number","ranged":"bool"}, lambda x: (.18 if x['ranged'] else .25)*x['eligible_pre_mitigation_damage'], "determination_charge_term", "Pre-mitigation basis; release/cap not supplied."),
    "deadmans_slow": ("item:dead-man-s-plate", "2.1", None, "wide5-2.1-item-dead-mans-plate-effect-rule-20261209", "50% slow", {"max_momentum_melee":"bool"}, lambda x: .5 if x['max_momentum_melee'] else None, "slow_ratio", "One-second historical slow; nonmax/ranged not inferred."),
    "statikk_bounce_limit": ("item:statikk-shiv", "7.3", None, "accel-7.3-item-statikk-shiv-effect-rule-20261209", "3/4/5/6", {"level":"level"}, lambda x: 3+sum(x['level']>=l for l in (5,9,13)), "published_bounce_count", "Does not infer unique targets or total proc events."),
    "statikk_magic_per_target": ("item:statikk-shiv", "7.3", None, "accel-7.3-item-statikk-shiv-effect-rule-20261209", "60 magic damage", {"target":"target"}, lambda x: 60 if x['target']=='champion' else 90, "raw_magic_per_target", "Eligible target; secondary on-hit independently documented, no recursive chain."),
    "bloodthirster_overheal": ("item:bloodthirster", "7.3", None, "accel-7.3-item-bloodthirster-effect-rule-20261209", "165–345", {"surplus_lifesteal_heal":"number","existing_shield":"number","level_cap":"number"}, lambda x: min(bounded(x['level_cap'],[165,345]),x['existing_shield']+x['surplus_lifesteal_heal']), "raw_shield_candidate", "Cap supplied; actual decay and suppression timing not inferred."),
    "essence_spellblade": ("item:essence-reaver", "7.3", None, "accel-7.3-item-essence-reaver-effect-rule-20261209", "135% base AD", {"base_ad":"number","crit_scaled_damage":"number"}, lambda x: 1.35*x['base_ad']+bounded(x['crit_scaled_damage'],[0,80]), "raw_physical", "Crit-derived term supplied, not assumed linear."),
    "heartsteel_5_0_damage": ("item:heartsteel", "5.0", None, "breadth-5.0-item-heartsteel-effect-rule-20261209", "120 + 5%", {"max_health":"number"}, lambda x: 120+.05*x['max_health'], "raw_physical", "Charged eligible hit only."),
    "heartsteel_5_0_gain": ("item:heartsteel", "5.0", None, "breadth-5.0-item-heartsteel-effect-rule-20261209", "15% of damage", {"eligible_damage_basis":"number"}, lambda x: .15*x['eligible_damage_basis'], "permanent_health_gain", "Damage basis stage supplied; no carry into 6.0+."),
    "heartsteel_6_0_damage": ("item:heartsteel", "6.0", None, "breadth-6.0-item-heartsteel-effect-rule-20261209", "140 + 3.5%", {"max_health":"number"}, lambda x: 140+.035*x['max_health'], "raw_physical", "Only new damage coefficient; other mechanics not carried forward."),
    "titanic_5_0_primary": ("item:titanic-hydra", "5.0", None, "breadth-5.0-item-titanic-hydra-effect-rule-20261209", "25 + 3%", {"bonus_health":"number","ranged":"bool"}, lambda x: (25+.03*x['bonus_health'])*(.75 if x['ranged'] else 1), "raw_physical_on_hit", "Historical only; structure and proc eligibility separate."),
    "titanic_5_0_cone": ("item:titanic-hydra", "5.0", None, "breadth-5.0-item-titanic-hydra-effect-rule-20261209", "80 + 10%", {"bonus_health":"number","ranged":"bool"}, lambda x: (80+.10*x['bonus_health'])*(.75 if x['ranged'] else 1), "raw_physical_cone_candidate", "Historical ranged multiplier interpretation; no duplicate primary hit."),
    "warmog_6_0_regen": ("item:warmog-s-armor", "6.0", None, "breadth-6.0-item-warmog-s-armor-effect-rule-20261209", "4.5%", {"max_health":"number"}, lambda x: .045*x['max_health'], "raw_heal_per_second", "Active passive only; later patch supersedes rate."),
    "oceanid_shield_bounds": ("item:oceanid-s-trident", "4.4", None, "breadth-4.4-item-oceanid-s-trident-effect-rule-20261209", "Area base 25% cap 45%", {"shield_before":"number","area":"bool","published_reduction_ratio":"ratio"}, lambda x: x['shield_before']*(1-bounded(x['published_reduction_ratio'],[.25,.45] if x['area'] else [.4,.6])), "shield_after_isolated_reduction", "Caller supplies AP-scaled coefficient; first application may affect existing shield."),
    "serpent_3_4_shield": ("item:serpent-s-fang", "3.4", None, "breadth-3.4-item-serpent-s-fang-effect-rule-20261209", "50% melee or 35% ranged", {"shield_before":"number","ranged":"bool"}, lambda x: x['shield_before']*(.65 if x['ranged'] else .5), "shield_after_isolated_reduction", "Historical new shield or first application; not healing."),
    "serpent_4_4_shield_bounds": ("item:serpent-s-fang", "4.4", None, "breadth-4.4-item-serpent-s-fang-effect-rule-20261209", "caps 60% melee/45% ranged", {"shield_before":"number","ranged":"bool","published_reduction_ratio":"ratio"}, lambda x: x['shield_before']*(1-bounded(x['published_reduction_ratio'],[.25,.45] if x['ranged'] else [.4,.6])), "shield_after_isolated_reduction", "Caller supplies AD-scaled coefficient; no interpolation or stacking."),
    "malignance_burn": ("item:malignance", "6.1", None, "breadth-6.1-item-malignance-effect-rule-20261209", "60 + 5% AP", {"ability_power":"number"}, lambda x: 60+.05*x['ability_power'], "raw_magic_per_second", "Ground occupancy supplied; flat MR reduction separate."),
    "black_cleaver_full_shred": ("item:black-cleaver", "7.1g", None, "breadth-7.1g-item-black-cleaver-effect-rule-20261209", "30%", {"full_stacks":"bool"}, lambda x: .30 if x['full_stacks'] else None, "target_armor_reduction_ratio", "Full stacks only; no per-stack interpolation or personal penetration."),
    "twinguard_full_resistance": ("item:amaranth-s-twinguard", "7.3", None, "breadth2-7.3-item-amaranth-s-twinguard-effect-rule-20261209", "30% bonus armor", {"full_stacks":"bool"}, lambda x: .30 if x['full_stacks'] else None, "published_resistance_modifier_ratio", "Raw modifier only; resistance basis/order not inferred."),
    "force_nature_full_mr": ("item:force-of-nature", "7.3", None, "breadth2-7.3-item-force-of-nature-effect-rule-20261209", "70 bonus magic resistance", {"full_stacks":"bool"}, lambda x: 70 if x['full_stacks'] else 0, "bonus_magic_resistance", "Former percentage reduction removed; no magic damage pipeline."),
    "shieldbow_4_4b": ("item:immortal-shieldbow", "4.4b", None, "wide5-4.4b-item-immortal-shieldbow-effect-rule-20261209", "3 per percentage point", {"crit_ratio":"ratio"}, lambda x: 300+3*100*x['crit_ratio'], "raw_shield", "Historical crit-scaled version only."),
    "guardian_angel_mana": ("item:guardian-angel", "7.2", None, "family-7.2-item-guardian-angel-effect-rule-20261209", "Restores all mana", {"max_mana":"number","mana_before":"number"}, lambda x: x['max_mana']-bounded(x['mana_before'],[0,x['max_mana']]), "mana_restored", "Resurrect completion only."),
    "phantom_dancer_ms": ("item:phantom-dancer", "7.3", None, "accel-7.3-item-phantom-dancer-effect-rule-20261209", "1% movement speed", {"stacks":"count"}, lambda x: .01*min(5,x['stacks']), "bonus_movement_speed_ratio", "Not total movement speed or cap formula."),
    "stormrazor_7_3d_damage": ("item:stormrazor", "7.3d", None, "accel-7.3d-item-stormrazor-effect-rule-20261209", "100 damage", {"eligible_procs":"count"}, lambda x: 100*x['eligible_procs'], "raw_damage", "Only explicit proc count; no 7.3 duration carry-forward."),
    "bloodletter_full_or_partial": ("item:bloodletter-s-curse", "7.2", None, "family-7.2-item-bloodletter-s-curse-effect-rule-20261209", "7.5% per stack", {"stacks":"count"}, lambda x: min(.30,.075*x['stacks']), "target_mr_reduction_ratio", "Not personal magic penetration; no ordering."),
    "gluttonous_omnivamp_full": ("item:gluttonous-greaves", "7.2", None, "assetdepth-7.2-item-gluttonous-greaves-effect-rule-20261209", "Base 5% omnivamp", {"eligible_takedowns":"count"}, lambda x: min(.1,.05+.005*x['eligible_takedowns']), "item_omnivamp_ratio", "Raw item-specific cap, no total vamp."),
    "essence_mana_refund": ("item:essence-reaver", "7.3", None, "accel-7.3-item-essence-reaver-effect-rule-20261209", "refund mana equal to half damage", {"eligible_damage_basis":"number"}, lambda x: .5*x['eligible_damage_basis'], "mana_refund", "Damage basis supplied; no inferred mitigation stage."),
    "dusk_and_dawn_damage": ("item:dusk-and-dawn", "7.3", None, "targeted-7.3-item-dusk-and-dawn-effect-rule-20261209", "0.75 base AD", {"base_ad":"number","ability_power":"number"}, lambda x: .75*x['base_ad']+.1*x['ability_power'], "raw_magic", "Do not conflate delayed additional on-hit with new basic attack."),
    "dusk_and_dawn_heal": ("item:dusk-and-dawn", "7.3", None, "targeted-7.3-item-dusk-and-dawn-effect-rule-20261209", "0.03 bonus health", {"ability_power":"number","bonus_health":"number"}, lambda x: .1*x['ability_power']+.03*x['bonus_health'], "raw_heal", "Separate raw healing component."),
}

STAGED_COMBAT_REFERENCES = {
    "lost_chapter_enlighten": ("lost_chapter_7_2", {"max_mana":"number"}, lambda c, x: c['mana_restore_ratio']*x['max_mana'], "raw_mana_restored_total", "Level-up only; no tick/cap assumption."),
    "edge_night_annul": ("edge_night_2_6", {"shield_ready":"bool","eligible_enemy_ability":"bool"}, lambda c, x: c['eligible_abilities_blocked'] if x['shield_ready'] and x['eligible_enemy_ability'] else 0, "eligible_ability_block_count", "No multi-hit or shield priority."),
    "divine_3_1_damage": ("divine_3_1", {"base_ad":"number","target_max_health":"number","ranged":"bool","monster":"bool"}, lambda c, x: min(max(c['minimum_base_ad_ratio']*x['base_ad'],c['ranged_damage_ratio' if x['ranged'] else 'melee_damage_ratio']*x['target_max_health']),c['monster_cap_base_ad_ratio']*x['base_ad']) if x['monster'] else max(c['minimum_base_ad_ratio']*x['base_ad'],c['ranged_damage_ratio' if x['ranged'] else 'melee_damage_ratio']*x['target_max_health']), "raw_physical_non_structure", "Eligible Spellblade hit, historical."),
    "divine_3_1_heal": ("divine_3_1", {"base_ad":"number","target_max_health":"number","ranged":"bool"}, lambda c, x: max(c['ranged_heal_ratio' if x['ranged'] else 'melee_heal_ratio']*x['target_max_health'],c['ranged_min_heal_base_ad_ratio' if x['ranged'] else 'melee_min_heal_base_ad_ratio']*x['base_ad']), "raw_champion_hit_heal", "Target must be champion; no healing modifiers."),
    "stormsurge_7_2_damage": ("stormsurge_7_2", {"ability_power":"number"}, lambda c, x: c['damage_base']+c['ap_ratio']*x['ability_power'], "raw_magic_squall", "Eligible delayed single or area branch, not both."),
    "stormsurge_7_2_threshold_term": ("stormsurge_7_2", {"target_max_health":"number"}, lambda c, x: c['trigger_max_hp_ratio']*x['target_max_health'], "damage_threshold_term", "Damage basis and event order not inferred."),
    "winter_approach_awe": ("winter_approach_7_3", {"max_mana":"number"}, lambda c, x: c['max_mana_health_ratio']*x['max_mana'], "bonus_health", "No snapshot order."),
    "winter_approach_charge": ("winter_approach_7_3", {"eligible_triggers":"count"}, lambda c, x: min(c['mana_cap'],c['mana_per_trigger']*x['eligible_triggers']), "bonus_mana", "Count supplied after window eligibility."),
    "shieldbow_7_3_lifeline": ("shieldbow_7_3", {"post_damage_health_ratio":"ratio","level_shield":"number","ranged":"bool","lifeline_ready":"bool"}, lambda c, x: bounded(x['level_shield'],[c['shield_ranged_low'],c['shield_ranged_high']] if x['ranged'] else [c['shield_melee_low'],c['shield_melee_high']]) if x['lifeline_ready'] and x['post_damage_health_ratio']<c['health_threshold'] else 0, "raw_shield_candidate", "Historical 7.3; no damage/shield priority."),
    "radiant_max_health_gain": ("radiant_6_3", {"max_health_before":"number"}, lambda c, x: c['health_ratio']*x['max_health_before'], "raw_health_gain", "Historical ultimate-triggered effect."),
    "radiant_heal_tick": ("radiant_6_3", {"owner_max_health_basis":"number","ranged":"bool"}, lambda c, x: c['heal_ratio']*x['owner_max_health_basis']*(c['ranged_heal_multiplier'] if x['ranged'] else 1), "raw_heal_per_second", "Caller supplies health snapshot and eligible target."),
    "radiant_7_0a_heal_term": ("radiant_7_0a", {"owner_max_health_basis":"number"}, lambda c, x: c['heal_ratio']*x['owner_max_health_basis'], "raw_heal_coefficient_term", "No previous ranged multiplier carried forward."),
    "boots_mana_7_1_regen": ("boots_mana_7_1", {"base_health_regen":"number","manaless":"bool"}, lambda c, x: c['base_health_regen_ratio']*x['base_health_regen'] if x['manaless'] else 0, "bonus_base_health_regeneration", "Manaless branch only; not total regeneration."),
    "mantle_7_3_health_gain": ("mantle_7_3", {"level_health_gain":"number"}, lambda c, x: bounded(x['level_health_gain'],[c['health_low'],c['health_high']]), "raw_health_gain", "Caller establishes Lifeline eligibility; no inferred level interpolation."),
    "mantle_7_3_total_heal": ("mantle_7_3", {"level_heal":"number","bonus_armor":"number","bonus_mr":"number","bonus_health":"number"}, lambda c, x: bounded(x['level_heal'],[c['heal_low'],c['heal_high']])+c['bonus_armor_ratio']*x['bonus_armor']+c['bonus_mr_ratio']*x['bonus_mr']+c['bonus_health_ratio']*x['bonus_health'], "raw_total_heal_over_duration", "Caller establishes trigger and snapshot; no tick schedule or heal modifiers."),
    "knight_redirect": ("knight_7_0d", {"eligible_damage_basis":"number"}, lambda c, x: c['redirect_ratio']*x['eligible_damage_basis'], "redirected_damage_component", "No mitigation stage or health threshold inferred."),
    "knight_heal": ("knight_7_0d", {"worthy_damage_dealt":"number"}, lambda c, x: c['heal_ratio']*x['worthy_damage_dealt'], "raw_heal", "Damage to champions by designated ally; no healing modifiers."),
    "thornmail_7_0_thorns": ("thornmail_7_0", {"bonus_armor":"number","bonus_health":"number"}, lambda c, x: c['base_damage']+c['bonus_armor_ratio']*x['bonus_armor']+c['bonus_health_ratio']*x['bonus_health'], "raw_magic_reflection", "Retaliation distinct from Entwine; historical."),
    "thornmail_7_2_health_term": ("thornmail_7_2", {"bonus_health":"number"}, lambda c, x: c['bonus_health_ratio']*x['bonus_health'], "raw_magic_scaling_term", "No previous base or armor coefficient carry-forward."),
    "warmog_7_0_regen": ("warmog_7_0", {"max_health":"number"}, lambda c, x: c['regen_ratio']*x['max_health'], "raw_heal_per_second", "Active passive only."),
    "warmog_7_0_received_amp": ("warmog_7_0", {"eligible_received_heal_shield":"number"}, lambda c, x: x['eligible_received_heal_shield']*(1+c['received_heal_shield_amp']), "heal_shield_after_isolated_amp", "No stacking or order inference."),
    "maw_7_0_shield": ("maw_7_0", {"post_damage_health_ratio":"ratio","magic_damage":"bool","level_shield":"number"}, lambda c, x: bounded(x['level_shield'],[c['magic_shield_low'],c['magic_shield_high']]) if x['magic_damage'] and x['post_damage_health_ratio']<c['health_threshold'] else 0, "raw_magic_shield_candidate", "Caller must establish Lifeline ready and purchase legality separately."),
    "bami_4_1_burn": ("bami_4_1", {"level_damage":"number","eligible_ticks":"count"}, lambda c, x: bounded(x['level_damage'],[c['tick_damage_low'],c['tick_damage_high']])*x['eligible_ticks'], "raw_magic", "Actual tick count and target modifiers not inferred."),
    "rylai_3_2_slow": ("rylai_3_2", {}, lambda c, x: c['slow_ratio'], "slow_ratio", "Historical coefficient only."),
    "rylai_6_3e_duration": ("rylai_6_3e", {}, lambda c, x: c['slow_duration'], "slow_duration_seconds", "No cross-patch combination."),
    "mercury_6_3e_reduction": ("mercury_6_3e", {"eligible_magic_damage":"number","level_reduction":"ratio"}, lambda c, x: x['eligible_magic_damage']*(1-bounded(x['level_reduction'],[c['reduction_low'],c['reduction_high']])), "damage_after_isolated_modifier", "Only champion magic damage; no global mitigation pipeline."),
}


def _check_reference_inputs(types, inputs):
    if set(inputs) != set(types):
        raise ValueError("incorrect input set")
    for k, kind in types.items():
        v = inputs[k]
        if kind == "bool":
            if type(v) is not bool:
                raise ValueError("boolean required")
        elif kind == "target":
            if v not in ("champion", "minion", "monster"):
                raise ValueError("unsupported target")
        else:
            _number(v)
            if kind in ("count", "level") and type(v) is not int:
                raise ValueError("integer required")
            if kind == "level":
                bounded(v, [1, 15])
            elif kind == "ratio":
                bounded(v, [0, 1])


def rule_quantitative_catalog(records, demand, typed_catalog=None):
    receipt = current_receipt(demand)
    base = typed_catalog if typed_catalog is not None else quantitative_catalog(records, demand)
    rules = {}
    for r in records:
        review = receipt["reviewed_claims"].get(r["id"])
        entity = receipt["aliases"].get(r["entity_id"], r["entity_id"])
        if (not review or entity not in receipt["catalog_ids"] or r["domain"] != "item"
            or r["field"] != "effect.rule" or r["mode"] != "standard_balance"
            or r["region"] != "global" or r["source_id"] != "riot_global"
            or not isinstance(r["value"], dict) or review["map"] != "summoners_rift"
            or any(review[k] != r[k] for k in ("entity_id", "patch", "field", "source_locator"))):
            continue
        rules[r["id"]] = {"record": r, "entity_id": entity, "variant": review["variant"]}
    staged = {r["key"]: r for r in demand["item_rift_scope_followup"]["quantitative_rule_expansion"]["staged_publisher_references"]
              if r["map"] == "summoners_rift" and r["mode"] == "standard_balance"
              and r["region"] == "global" and r["source_id"] == "riot_global"
              and r["status"] == "reference_only" and r["current_admission"] is False}
    items = []
    for item in base["items"]:
        entity = item["entity_id"]
        rule_keys = [k for k, s in RULE_COMBAT_REFERENCES.items() if s[0] == entity]
        staged_keys = [k for k, s in STAGED_COMBAT_REFERENCES.items()
                       if s[0] in staged and staged[s[0]]["entity_id"] == entity]
        has_reference = item["disposition"] != "no_reviewed_quantitative_effect" or bool(rule_keys or staged_keys)
        items.append({**item, "rule_composite_keys": rule_keys, "staged_composite_keys": staged_keys,
                      "has_quantitative_reference": has_reference})
    return {"typed": base, "rules": rules, "staged": staged, "items": items,
            "runtime_activation_allowed": False}


def evaluate_rule_combat_reference(catalog, key, **inputs):
    if key in RULE_COMBAT_REFERENCES:
        entity, patch, variant, cid, anchor, types, op, output, limitation = RULE_COMBAT_REFERENCES[key]
        row = catalog["rules"].get(cid)
        if (not row or (row["entity_id"], row["record"]["patch"], row["variant"]) != (entity, patch, variant)
            or anchor not in json.dumps(row["record"]["value"], ensure_ascii=False)):
            raise ValueError("exact reviewed source rule absent or changed")
        _check_reference_inputs(types, inputs)
        result = op(inputs)
        source = {"claim_id": cid, "source_locator": row["record"]["source_locator"]}
    elif key in STAGED_COMBAT_REFERENCES:
        sid, types, op, output, limitation = STAGED_COMBAT_REFERENCES[key]
        row = catalog["staged"].get(sid)
        if not row:
            raise ValueError("missing scoped staged publisher receipt")
        entity, patch, variant = row["entity_id"], row["patch"], None
        _check_reference_inputs(types, inputs)
        result = op(row["facts"], inputs)
        source = {"staged_receipt": sid, "source_locator": row["source_locator"]}
    else:
        raise ValueError("unknown rule-derived combat reference")
    if result is not None and type(result) is not bool and not math.isfinite(result):
        raise ValueError("nonfinite result")
    return {"reference_key": key, "entity_id": entity, "patch": patch, "variant": variant,
            "result": result, "output": output, "source": source, "limitation": limitation,
            "current_gameplay_verified": False, "runtime_activation_allowed": False}


def rule_interaction_reference(catalog, key, **inputs):
    ev = lambda k, **x: evaluate_rule_combat_reference(catalog, k, **x)
    if key == "on_hit_components_7_3":
        _check_reference_inputs({"bonus_ap":"number", "eligible_on_hit_count":"count"}, inputs)
        nashor = ev("nashor_gnaw", bonus_ap=inputs["bonus_ap"])
        typed = catalog["typed"]
        wit = evaluate_effect_reference(typed,"item:wit-s-end","7.3",None,"effect.on_hit_magic_damage")
        guinsoo = evaluate_effect_reference(typed,"item:guinsoo-s-rageblade","7.3",None,"effect.on_hit_magic_damage")
        n = inputs["eligible_on_hit_count"]
        result = {"nashor_raw":n*nashor["result"],"wit_raw":n*wit["result"],"guinsoo_raw":n*guinsoo["result"],
                  "actual_proc_count":None,"combined_if_all_eligible":n*(nashor["result"]+wit["result"]+guinsoo["result"])}
        refs = [nashor,wit,guinsoo]
        limitation = "Caller-supplied eligible on-hit count only; no recursion, Runaan propagation, Kraken attack count or Dusk timing inferred."
    elif key == "wounds_comparison_4_4":
        _check_reference_inputs({"eligible_heal":"number"}, inputs)
        a = ev("chempunk_wounds", **inputs)
        b = ev("morello_4_4_wounds", **inputs)
        result = {"chempunk_alone":a["result"],"morello_alone":b["result"],"combined":None}
        refs = [a,b]
        limitation = "Compare separate active wound effects. No strongest-only or stacking admission."
    elif key == "shield_suppression_comparison_4_4":
        _check_reference_inputs({"shield_before":"number","ranged":"bool","area":"bool",
                                 "serpent_reduction":"ratio","oceanid_reduction":"ratio"},inputs)
        a = ev("serpent_4_4_shield_bounds",shield_before=inputs["shield_before"],ranged=inputs["ranged"],published_reduction_ratio=inputs["serpent_reduction"])
        b = ev("oceanid_shield_bounds",shield_before=inputs["shield_before"],area=inputs["area"],published_reduction_ratio=inputs["oceanid_reduction"])
        result = {"serpent_alone":a["result"],"oceanid_alone":b["result"],"combined":None}
        refs = [a,b]
        limitation = "Caller supplies source-bounded scaled reductions. Existing shield vs new shield and first application require eligibility; stacking unresolved."
    elif key == "knight_redirect_partition_7_0d":
        _check_reference_inputs({"eligible_damage_basis":"number"},inputs)
        a = ev("knight_redirect",**inputs)
        result = {"redirected_component":a["result"],"remaining_component":inputs["eligible_damage_basis"]-a["result"],
                  "owner_post_mitigation_damage":None,"ally_post_mitigation_damage":None}
        refs = [a]
        limitation = "Arithmetic partition at caller-supplied basis only; no ordering of armor, shields, true damage or other redirection."
    else:
        raise ValueError("unreviewed rule interaction")
    return {"interaction":key,"result":result,"references":refs,"limitation":limitation,
            "current_interaction_admitted":False,"runtime_activation_allowed":False}



# Reference-only normalized publisher deltas. Distinct stat/passive fields stay distinct.
DELTA_FIELDS = {
  "attack_speed_ratio": "stats.attack_speed_bonus",
  "flurry_as_ratio": "effect.attack_speed_granted",
  "flurry_cooldown": "effect.cooldown",
  "harmony_ratio": "effect.harmony_mana_ratio",
  "price": "price",
  "health": "stats.health",
  "trigger_threshold": "effect.trigger_health_threshold",
  "extra_energized_stacks": "effect.energized_stacks_per_attack",
  "opening_barrage_crit_damage_ratio": "effect.guaranteed_crit_damage_multiplier",
  "opening_barrage_true_damage_ratio": "effect.bonus_true_damage_if_crit_ratio",
  "attack_damage": "stats.attack_damage",
  "heal_shield_power": "stats.heal_shield_power",
  "bolt_damage": "effect.bolt_damage",
  "bolt_ms_ratio": "effect.bolt_movement_speed",
  "first_projectile": "effect.first_projectile_damage",
  "subsequent_projectile": "effect.secondary_projectile_damage",
  "mana_refund_ratio": "effect.mana_refund_ratio",
  "health_per_stack": "effect.health_per_stack",
  "mana_per_stack": "effect.mana_per_stack",
  "movement_speed_ratio": "stats.movement_speed_bonus",
  "spellblade_ap_ratio": "effect.spellblade_ap_ratio",
  "active_damage": "effect.active_damage",
  "ability_power": "stats.ability_power",
  "gold_per_minute": "effect.gold_per_minute",
  "melee_shield_range": "effect.shield_melee_range",
  "ranged_shield_range": "effect.shield_ranged_range",
  "on_hit_heal": "effect.on_hit_healing",
  "granted_attack_speed_ratio": "effect.attack_speed_granted",
  "melee_current_health_ratio": "effect.target_current_health_ratio_melee"
}

def _delta_value(value):
    if isinstance(value, dict) and "base" in value and "terms" in value:
        terms = _comparison_value(value)["terms"]
        if len(terms)==1 and terms[0]["variable"]=="ability_power":
            return [value["base"],terms[0]["coefficient"]]
    return value

def patch_delta_candidates(records, demand, target="7.3h"):
    """Navigate the reviewed delta chain; never promote values to current facts."""
    if not patch_order("7.3") <= patch_order(target) <= patch_order("7.3h"):
        raise ValueError("reviewed delta chain limited to 7.3–7.3h")
    receipt=current_receipt(demand)
    data=demand["item_rift_scope_followup"]["completion_7_3h"]["patch_delta_receipt"]
    groups={}
    for r in data["records"]:
        if (r["map"]!="summoners_rift" or r["scope"]!="publisher standard item section"
            or r["current_admission"] is not False or r["entity_id"] not in receipt["catalog_ids"]
            or not r["source_locator"].startswith("https://wildrift.leagueoflegends.com/")
            or r["patch"] in data["no_standard_item_changes"]):
            continue
        if patch_order(r["patch"])<=patch_order(target):
            groups.setdefault((r["entity_id"],DELTA_FIELDS[r["parameter"]]),[]).append(r)
    known={(r["entity_id"],DELTA_FIELDS[r["parameter"]]):r for r in data["known_discontinuities"]}
    batch=catalog_batch(records,receipt,"7.3")
    ids={cid for row in batch["rows"] for cid in row["claim_ids"]}
    base={}
    for r in records:
        if r["id"] in ids and receipt["reviewed_claims"][r["id"]]["variant"] is None:
            base.setdefault((receipt["aliases"].get(r["entity_id"],r["entity_id"]),r["field"]),[]).append(r)
    out=[]
    for key, changes in sorted(groups.items()):
        changes=sorted(changes,key=lambda r:patch_order(r["patch"]))
        newest=changes[-1]
        top=[r for r in changes if r["patch"]==newest["patch"]]
        collision=len({json.dumps(r["after"],sort_keys=True) for r in top})>1
        refs=base.get(key,[])
        values={json.dumps(_delta_value(r["value"]),sort_keys=True) for r in refs}
        link=("conflict" if len(values)>1 else "not_linked" if not values else
              "matches_before" if json.loads(next(iter(values)))==changes[0]["before"] else "discontinuity")
        if key in known:
            link="discontinuity"
        out.append({"entity_id":key[0],"field":key[1],"variant":None,"source_patch":newest["patch"],
                    "announced_value":None if collision else newest["after"],
                    "status":"conflict" if collision else "direct_target_patch_delta" if newest["patch"]==target else "older_publisher_delta_candidate",
                    "baseline_link":link,"baseline_claim_ids":sorted(r["id"] for r in refs),
                    "chain_breaks":[b["patch"] for a,b in zip(changes,changes[1:]) if a["after"]!=b["before"]],
                    "delta_history":changes,"canonical_value":None,"current_shop_legal":None})
    return {"target_patch":target,"map":"summoners_rift","mode":"standard_balance","rows":out,
            "current_complete_formula":None,"runtime_activation_allowed":False}

def equipment_effect_gap_review(demand):
    receipt=demand["item_rift_scope_followup"]["quantitative_rule_expansion"]["gap_resolution"]
    return {"rows":receipt["nine_identity_review"],"current_admissions":0,"runtime_activation_allowed":False}

def documented_event_contract(demand,patch,entity,event):
    if patch!="7.3":
        raise ValueError("event contract reviewed only at 7.3")
    entries=demand["item_rift_scope_followup"]["quantitative_rule_expansion"]["gap_resolution"]["event_contract"]
    row=next((r for r in entries if (r["entity_id"],r["event"])==(entity,event) and r["map"]=="summoners_rift"
              and r["mode"]=="standard_balance" and r["region"]=="global" and r["current_admission"] is False),None)
    return {**(row or {"entity_id":entity,"event":event,"relation":None}),"patch":patch,
            "actual_proc_count":None,"current_interaction_admitted":False,"runtime_activation_allowed":False}

def conditional_combat_order_reference(catalog,demand,key,**inputs):
    """Documented partial order with caller-supplied eligibility, not simulation."""
    if key=="defy_remaining_damage_7_3":
        _check_reference_inputs({"bonus_ad":"number","remaining_deferred_damage":"number","qualified_death":"bool"},inputs)
        heal=evaluate_combat_reference(catalog["typed"],"death_dance_defy",bonus_ad=inputs["bonus_ad"])
        active=inputs["qualified_death"]
        result={"deferred_damage_cleared":inputs["remaining_deferred_damage"] if active else 0,
                "remaining_deferred_damage":0 if active else inputs["remaining_deferred_damage"],
                "raw_heal_over_two_seconds":heal["result"] if active else 0}
        refs=[heal,documented_event_contract(demand,"7.3","item:death-s-dance","qualified_champion_death")]
    elif key=="secondary_on_hit_7_3":
        if set(inputs)!={"secondary_targets","per_eligible_on_hit","item"}:
            raise ValueError("incorrect input set")
        _check_reference_inputs({"secondary_targets":"count","per_eligible_on_hit":"number"},
                                {k:v for k,v in inputs.items() if k!="item"})
        entity=inputs["item"]
        row=documented_event_contract(demand,"7.3",entity,"secondary_target")
        if row["relation"]!="applies_on_hit":
            raise ValueError("secondary on-hit not established")
        n=bounded(inputs["secondary_targets"],[0,2] if entity=="item:runaan-s-hurricane" else [0,6])
        result={"conditional_secondary_raw_on_hit":n*inputs["per_eligible_on_hit"],
                "additional_basic_attack_count":None,"recursive_proc_count":None,"actual_secondary_count":None}
        refs=[row]
    elif key=="essence_spellblade_window_7_3":
        _check_reference_inputs({"seconds_since_cast":"number","cooldown_ready":"bool","next_basic_attack":"bool",
                                 "base_ad":"number","crit_scaled_damage":"number"},inputs)
        raw=evaluate_rule_combat_reference(catalog,"essence_spellblade",base_ad=inputs["base_ad"],crit_scaled_damage=inputs["crit_scaled_damage"])
        active=inputs["cooldown_ready"] and inputs["next_basic_attack"]
        eligible=None if active and inputs["seconds_since_cast"]==10 else active and inputs["seconds_since_cast"]<10
        result={"eligible_candidate":eligible,"raw_spellblade":None if eligible is None else raw["result"] if eligible else 0,
                "actual_mana_refund":None,"cooldown_start_event":None}
        refs=[raw,documented_event_contract(demand,"7.3","item:essence-reaver","next_basic_attack_after_cast")]
    elif key=="helia_consumption_7_3":
        _check_reference_inputs({"existing_storage":"number","eligible_pre_mitigation_damage":"number","level_cap":"number",
                                 "heal_or_shield_other_ally":"bool"},inputs)
        storage=evaluate_combat_reference(catalog["typed"],"helia_storage",**{k:inputs[k] for k in ("existing_storage","eligible_pre_mitigation_damage","level_cap")})
        amount=storage["result"]
        active=inputs["heal_or_shield_other_ally"]
        result={"raw_heal":amount if active else 0,"stored_after_event":0 if active else amount,
                "harmonic_chain_recursion":None,"ardent_buff_order":None}
        refs=[storage,documented_event_contract(demand,"7.3","item:echoes-of-helia","heal_or_shield_other_ally")]
    else:
        raise ValueError("unreviewed interaction")
    return {"interaction":key,"patch":"7.3","result":result,"references":refs,
            "current_interaction_admitted":False,"runtime_activation_allowed":False}



# One announced field per expression. Never join different source patches into a
# complete current item effect or infer eligibility, caps, proc count, or order.
DELTA_ARITHMETIC_REFERENCES = {
    "bork_melee_delta": ("item:blade-of-the-ruined-king", "effect.target_current_health_ratio_melee", "multiply", "target_current_health", "number"),
    "lich_bane_ap_term_delta": ("item:lich-bane", "effect.spellblade_ap_ratio", "multiply", "ability_power", "number"),
    "luden_first_projectile_delta": ("item:luden-s-echo", "effect.first_projectile_damage", "linear", "ability_power", "number"),
    "luden_subsequent_projectile_delta": ("item:luden-s-echo", "effect.secondary_projectile_damage", "linear", "ability_power", "number"),
    "rocketbelt_active_delta": ("item:hextech-rocketbelt", "effect.active_damage", "linear", "ability_power", "number"),
    "rod_mana_refund_delta": ("item:rod-of-ages", "effect.mana_refund_ratio", "multiply", "eligible_mana_spent", "number"),
    "rod_health_stack_delta": ("item:rod-of-ages", "effect.health_per_stack", "multiply", "eligible_stacks", "count"),
    "rod_mana_stack_delta": ("item:rod-of-ages", "effect.mana_per_stack", "multiply", "eligible_stacks", "count"),
    "berserker_on_hit_heal_delta": ("item:berserker-s-greaves", "effect.on_hit_healing", "multiply", "eligible_hits", "count"),
    "gunmetal_on_hit_heal_delta": ("item:gunmetal-greaves", "effect.on_hit_healing", "multiply", "eligible_hits", "count"),
    "shieldbow_melee_range_delta": ("item:immortal-shieldbow", "effect.shield_melee_range", "range", "level_shield", "number"),
    "shieldbow_ranged_range_delta": ("item:immortal-shieldbow", "effect.shield_ranged_range", "range", "level_shield", "number"),
    "stormrazor_bolt_delta": ("item:stormrazor", "effect.bolt_damage", "multiply", "eligible_procs", "count"),
}

def evaluate_delta_reference(projection,key,**inputs):
    """Evaluate a published delta component, retaining the actual source patch."""
    import math
    if key not in DELTA_ARITHMETIC_REFERENCES:
        raise ValueError("unreviewed delta expression")
    entity,field,op,arg,kind=DELTA_ARITHMETIC_REFERENCES[key]
    _check_reference_inputs({arg:kind},inputs)
    if (projection.get("map")!="summoners_rift" or projection.get("mode")!="standard_balance"
        or projection.get("runtime_activation_allowed") is not False):
        raise ValueError("invalid projection scope")
    target=projection["target_patch"]
    if not patch_order("7.3")<=patch_order(target)<=patch_order("7.3h"):
        raise ValueError("outside reviewed patch chain")
    candidates=[r for r in projection["rows"] if (r["entity_id"],r["field"])==(entity,field)]
    if len(candidates)!=1:
        raise ValueError("delta unavailable or ambiguous for requested patch")
    row=candidates[0]
    actual=row["source_patch"]
    expected="direct_target_patch_delta" if actual==target else "older_publisher_delta_candidate"
    if (patch_order(actual)>patch_order(target) or row["status"]!=expected
        or row["canonical_value"] is not None or row["current_shop_legal"] is not None
        or row["variant"] is not None):
        raise ValueError("delta not an eligible reference")
    sources=[r for r in row["delta_history"] if r["patch"]==actual]
    value=row["announced_value"]
    if not sources or any(r["entity_id"]!=entity or DELTA_FIELDS.get(r["parameter"])!=field
                          or r["map"]!="summoners_rift" or r["scope"]!="publisher standard item section"
                          or r["current_admission"] is not False or r["after"]!=value
                          or not r["source_locator"].startswith("https://wildrift.leagueoflegends.com/")
                          for r in sources):
        raise ValueError("inconsistent publisher delta provenance")
    x=inputs[arg]
    if op=="multiply":
        _number(value)
        result=value*x
    else:
        if not isinstance(value,list) or len(value)!=2:
            raise ValueError("expected two-component delta")
        for v in value:
            _number(v)
        result=value[0]+value[1]*x if op=="linear" else bounded(x,value)
    if not math.isfinite(result):
        raise ValueError("nonfinite result")
    return {"expression":key,"entity_id":entity,"field":field,
            "target_patch":target,"source_patch":actual,"status":expected,
            "result":result,"announced_value":value,"baseline_link":row["baseline_link"],
            "chain_breaks":row["chain_breaks"],"sources":sources,
            "current_complete_formula":None,"canonical_value":None,"current_shop_legal":None,
            "runtime_activation_allowed":False}



def combat_resolution_references(demand, records):
    """Read-only cross-domain reference receipt, not a total order or current game model."""
    r = demand["combat_resolution"]
    if (r["map"], r["mode"], r["region"], r["target_patch"]) != (
            "summoners_rift", "standard_balance", "global", "7.3h"):
        raise ValueError("unsupported combat reference scope")
    if r["runtime_activation_allowed"] is not False or r["current_rules_admitted"] != 0:
        raise ValueError("unexpected admission")
    index = {x["id"]: x for x in records}
    ids = set()
    for row in r["rules"] + r["hypotheses"]:
        if row["id"] in ids or row["current_admission"] is not False:
            raise ValueError("duplicate or admitted reference")
        ids.add(row["id"])
        for cid in row.get("claim_ids", []):
            claim = index.get(cid)
            if (claim is None or claim["patch"] != row["source_patch"]
                    or claim["source_id"] != "riot_global"
                    or claim["source_locator"] != row["source_locator"]):
                raise ValueError("invalid source claim pointer")
    return r


def spell_pair_reference(demand, records, first, second, *, patch="7.3h",
                         map_name="summoners_rift", mode="standard_balance", region="global"):
    """Research dispositions, not legal loadouts or executable spell effects."""
    if (patch, map_name, mode, region) != ("7.3h", "summoners_rift", "standard_balance", "global"):
        raise ValueError("unsupported spell pair research scope")
    r = demand["spell_pair_resolution"]
    if r["runtime_activation_allowed"] is not False or r["stats"]["current_admitted"] != 0:
        raise ValueError("unexpected spell pair admission")
    if first not in r["catalog"] or second not in r["catalog"]:
        raise ValueError("unknown spell identity")
    pair = [x for x in r["pairs"] if x["entities"] == sorted([first, second])]
    if len(pair) != 1 or pair[0]["current_admission"] is not False:
        raise ValueError("missing or duplicate pair")
    sources = {x["id"]: x for x in r["references"]}
    claims = {x["id"]: x for x in records}
    refs = []
    for key in pair[0]["reference_ids"]:
        ref = sources[key]
        if ref["current_admission"] is not False:
            raise ValueError("unexpected source admission")
        for cid in ref["claim_ids"]:
            if cid not in claims or claims[cid]["source_locator"] not in ref["source_locators"]:
                raise ValueError("missing provenance")
        refs.append(ref)
    parameters = {x["id"]: x for x in r.get("parameter_references", [])}
    selected_parameters = []
    for key in pair[0].get("parameter_reference_ids", []):
        parameter = parameters[key]
        if parameter["current_interaction_admitted"] is not False:
            raise ValueError("unexpected parameter interaction admission")
        if parameter["status"] == "exact_target_publisher_parameter" and parameter["source_patch"] != patch:
            raise ValueError("wrong target parameter patch")
        for cid in parameter["claim_ids"]:
            if cid not in claims or claims[cid]["source_locator"] != parameter["source_locator"]:
                raise ValueError("missing parameter provenance")
        selected_parameters.append(parameter)
    completion = pair[0].get("completion")
    if completion is not None:
        review = r["completion_review"]
        if completion["finding"] not in {x["id"] for x in review["findings"]}:
            raise ValueError("missing completion finding")
        if completion["current_admission"] is not False or completion["actual_result"] is not None:
            raise ValueError("invalid empirical admission")
        dispositions = completion["question_dispositions"]
        if [x["question"] for x in dispositions] != pair[0]["component_questions"] or any(
            x["state"] != "external_evidence_required" or x["actual_result"] is not None for x in dispositions
        ):
            raise ValueError("invalid question disposition")
    return {**pair[0], "references": refs, "parameter_references": selected_parameters,
            "target_patch": patch, "runtime_activation_allowed": False}


def spell_pair_scenario(key, **inputs):
    """Compare explicit conditional inputs; no game-specific defaults."""
    if key == "repeat_heal":
        _check_reference_inputs({"raw_heal":"number", "missing_health":"number",
                                 "recently_healed":"bool", "repeat_multiplier":"ratio",
                                 "wounds_ratio":"ratio"}, inputs)
        h = inputs["raw_heal"]*(inputs["repeat_multiplier"] if inputs["recently_healed"] else 1)
        return combat_resolution_scenario("healing_component", raw_heal=h, amp_multiplier=1,
                  reduction=inputs["wounds_ratio"], missing_health=inputs["missing_health"])
    if key == "shield_tick":
        _check_reference_inputs({"eligible_damage":"number", "active_eligible_shield":"number"}, inputs)
        d, s = inputs["eligible_damage"], inputs["active_eligible_shield"]
        absorbed = min(d,s)
        result = {"absorbed":absorbed, "health_damage":d-absorbed,
                  "remaining_shield":s-absorbed, "actual_tick_eligibility":None}
    elif key == "cleanse_components":
        _check_reference_inputs({"active_dot":"bool", "active_wounds":"bool", "active_slow":"bool",
                                 "active_damage_reduction":"bool", "removes_dot":"bool",
                                 "removes_wounds":"bool", "removes_slow":"bool",
                                 "removes_damage_reduction":"bool"}, inputs)
        result = {k: inputs["active_"+k] and not inputs["removes_"+k]
                  for k in ("dot","wounds","slow","damage_reduction")}
        result["actual_removal_policy"] = None
    elif key == "objective_race":
        _check_reference_inputs({"health":"number","first_eligible_damage":"number",
                                 "second_eligible_damage":"number"}, inputs)
        h,a,b = inputs["health"],inputs["first_eligible_damage"],inputs["second_eligible_damage"]
        def order(x,y):
            if h == 0:
                return None
            return 1 if x >= h else 2 if x+y >= h else None
        result = {"first_then_second_lethal_position":order(a,b),
                  "second_then_first_lethal_position":order(b,a),
                  "actual_server_order":None}
    elif key == "heal_overlap_comparison":
        _check_reference_inputs({"raw_heal":"number","missing_health":"number",
                                 "repeat_multiplier":"ratio","wounds_ratio":"ratio"}, inputs)
        h,m,f,w = (inputs[k] for k in ("raw_heal","missing_health","repeat_multiplier","wounds_ratio"))
        result = {"multiplicative":min(m,h*f*(1-w)),
                  "strongest_only":min(m,h*min(f,1-w)),
                  "additive_reductions":min(m,h*max(0,f-w)),
                  "actual_combination_policy":None}
    elif key == "teleport_destination_candidate":
        _check_reference_inputs({"elapsed":"number","early_limit":"number",
                                 "allied_structure":"bool","allied_champion":"bool",
                                 "allied_ward":"bool","enemy_inhibitor_area":"bool"}, inputs)
        s,c,w = (inputs[k] for k in ("allied_structure","allied_champion","allied_ward"))
        if sum((s,c,w)) > 1:
            raise ValueError("ambiguous destination class")
        result = {"conditional_destination_eligible":not inputs["enemy_inhibitor_area"] and
                  (s or (inputs["elapsed"] >= inputs["early_limit"] and (c or w))),
                  "actual_channel_completion":None,"actual_refund":None}
    elif key == "smite_tier_candidate":
        _check_reference_inputs({"consumed_stacks":"count","first_threshold":"count",
                                 "second_threshold":"count","base_damage":"number",
                                 "first_damage":"number","second_damage":"number"}, inputs)
        n,a,b = (inputs[k] for k in ("consumed_stacks","first_threshold","second_threshold"))
        if not 0 < a < b:
            raise ValueError("invalid upgrade thresholds")
        tier = 2 if n >= b else 1 if n >= a else 0
        result = {"conditional_tier":tier,
                  "conditional_monster_damage":inputs[("base_damage","first_damage","second_damage")[tier]],
                  "actual_cast_charges":None,"actual_champion_damage":None}
    elif key == "exhaust_component_comparison":
        _check_reference_inputs({"champion_cast_damage":"number","monster_cast_damage":"number",
                                 "jungle_burn_damage":"number","reduction":"ratio",
                                 "champion_cast_eligible":"bool","monster_cast_eligible":"bool",
                                 "jungle_burn_eligible":"bool"}, inputs)
        result = {k: inputs[k+"_damage"] * (1-inputs["reduction"] if inputs[k+"_eligible"] else 1)
                  for k in ("champion_cast","monster_cast","jungle_burn")}
        result["actual_eligibility"] = None
    elif key == "shield_expiry_comparison":
        _check_reference_inputs({"eligible_damage":"number","shield":"number",
                                 "tick_time":"number","expiry_time":"number"}, inputs)
        damage, shield = inputs["eligible_damage"], inputs["shield"]
        t, e = inputs["tick_time"], inputs["expiry_time"]
        before = min(damage, shield) if t <= e else 0
        after = min(damage, shield) if t < e else 0
        result = {"tick_first_health_damage":damage-before,
                  "expiry_first_health_damage":damage-after,
                  "actual_equal_timestamp_priority":None}
    elif key == "repeat_debuff_comparison":
        _check_reference_inputs({"first_ratio":"ratio","second_ratio":"ratio",
                                 "first_remaining":"number","second_duration":"number"}, inputs)
        a = inputs["first_ratio"] if inputs["first_remaining"] > 0 else 0
        b = inputs["second_ratio"] if inputs["second_duration"] > 0 else 0
        result = {"strongest_only":max(a,b),"multiplicative":1-(1-a)*(1-b),
                  "additive_capped":min(1,a+b),"actual_overlap_policy":None,
                  "actual_refresh_duration":None}
    elif key == "shield_pool_candidate":
        _check_reference_inputs({"first":"number","second":"number","same_recipient":"bool"}, inputs)
        a,b = inputs["first"],inputs["second"]
        result = {"separate_recipient_pools":[a,b] if not inputs["same_recipient"] else None,
                  "same_recipient_additive":a+b if inputs["same_recipient"] else None,
                  "same_recipient_strongest":max(a,b) if inputs["same_recipient"] else None,
                  "actual_pool_policy":None}
    elif key == "cast_sequence_candidate":
        _check_reference_inputs({"first_eligible":"bool","second_eligible_before":"bool",
                                 "second_eligible_after":"bool","first_locks_second":"bool"}, inputs)
        result = {"conditional_second_before":inputs["second_eligible_before"],
                  "conditional_second_after":inputs["first_eligible"] and inputs["second_eligible_after"]
                                             and not inputs["first_locks_second"],
                  "actual_cast_policy":None}
    elif key == "heal_damage_order_candidate":
        _check_reference_inputs({"health":"number","max_health":"number","heal":"number",
                                 "damage":"number","shield":"number"}, inputs)
        h,m,q,d,s = (inputs[k] for k in ("health","max_health","heal","damage","shield"))
        if not 0 < h <= m:
            raise ValueError("invalid living health state")
        damage = max(0,d-s)
        before = max(0,min(m,h+q)-damage)
        after_hit = max(0,h-damage)
        result = {"heal_first_health":before,"damage_first_health":min(m,after_hit+q) if after_hit else 0,
                  "actual_order":None}
    elif key == "cleanse_reapply_candidate":
        _check_reference_inputs({"active":"bool","removal_eligible":"bool","new_application":"bool",
                                 "immunity_active":"bool","immunity_eligible":"bool"}, inputs)
        residual = inputs["active"] and not inputs["removal_eligible"]
        new = inputs["new_application"] and not (inputs["immunity_active"] and inputs["immunity_eligible"])
        result = {"conditional_residual":residual,"conditional_new_application":new,
                  "conditional_active":residual or new,"actual_component_policy":None}
    elif key == "movement_overlap_candidate":
        _check_reference_inputs({"base_speed":"number","first_bonus":"ratio","second_bonus":"ratio",
                                 "slow":"ratio"}, inputs)
        b,a,c,s = (inputs[k] for k in ("base_speed","first_bonus","second_bonus","slow"))
        result = {"additive_bonuses_then_slow":b*(1+a+c)*(1-s),
                  "multiplicative_bonuses_then_slow":b*(1+a)*(1+c)*(1-s),
                  "strongest_bonus_then_slow":b*(1+max(a,c))*(1-s),
                  "actual_speed_curve":None}
    elif key == "heal_mark_candidate":
        _check_reference_inputs({"elapsed":"number","mark_duration":"number","same_recipient":"bool",
                                 "source_eligible":"bool","heal":"number","multiplier":"ratio"}, inputs)
        marked = inputs["same_recipient"] and inputs["source_eligible"] and inputs["elapsed"] < inputs["mark_duration"]
        result = {"conditional_mark_active":marked,
                  "conditional_heal":inputs["heal"]*(inputs["multiplier"] if marked else 1),
                  "actual_mark_duration":None,"actual_source_eligibility":None}
    elif key == "damage_snapshot_candidate":
        _check_reference_inputs({"raw_tick":"number","reduction":"ratio","eligible":"bool",
                                 "active_at_cast":"bool","active_at_tick":"bool"}, inputs)
        d,r = inputs["raw_tick"],inputs["reduction"]
        result = {"cast_snapshot":d*(1-r if inputs["eligible"] and inputs["active_at_cast"] else 1),
                  "tick_evaluation":d*(1-r if inputs["eligible"] and inputs["active_at_tick"] else 1),
                  "actual_snapshot_policy":None}
    elif key == "channel_interruption_candidate":
        _check_reference_inputs({"elapsed":"number","channel_duration":"number","interrupt_event":"bool",
                                 "interrupt_eligible":"bool","destination_valid":"bool",
                                 "caster_alive":"bool"}, inputs)
        t,d = inputs["elapsed"],inputs["channel_duration"]
        valid = inputs["caster_alive"] and inputs["destination_valid"]
        interrupted = inputs["interrupt_event"] and inputs["interrupt_eligible"]
        result = {"interrupt_first_completion":valid and t>=d and not (interrupted and t==d),
                  "completion_first_completion":valid and t>=d,
                  "conditional_interrupted_before":interrupted and t<d,
                  "actual_priority":None,"actual_refund":None}
    elif key == "takedown_extension_candidate":
        _check_reference_inputs({"remaining":"number","extension":"number","qualifying":"bool"}, inputs)
        result = {"conditional_remaining":inputs["remaining"]+inputs["extension"]
                  if inputs["remaining"]>0 and inputs["qualifying"] else inputs["remaining"],
                  "actual_credit_policy":None}
    else:
        raise ValueError("unknown spell pair scenario")
    return {"scenario":key,"result":result,"status":"conditional_arithmetic_only",
            "current_interaction_admitted":False,"runtime_activation_allowed":False}


def combat_resolution_lookup(demand, records, patch, *, entity=None, family=None,
                             region="global", mode="standard_balance", map_name="summoners_rift"):
    """Exact source patch navigation; hypotheses are separate and never admitted."""
    receipt = combat_resolution_references(demand, records)
    if family is not None and family not in {"attack", "resistance", "damage", "stacking", "sustain"}:
        raise ValueError("unknown combat family")
    allowed = (region, mode, map_name) == ("global", "standard_balance", "summoners_rift")
    def matches(row):
        return (family is None or row["family"] == family) and (entity is None or entity in row["entities"])
    refs = [row for row in receipt["rules"] if allowed and row["source_patch"] == patch and matches(row)]
    hypotheses = [row for row in receipt["hypotheses"] if allowed and matches(row)]
    return {"source_patch": patch, "state": "historical_reference" if refs else "no_exact_scope",
            "references": refs, "hypotheses": hypotheses, "global_order": None,
            "current_interaction_admitted": False, "runtime_activation_allowed": False}


def combat_resolution_scenario(key, **inputs):
    """Isolated arithmetic for explicit hypothetical inputs only.

    No effect is automatically eligible. No patch defaults, timing scheduler,
    recursion, or inferred composition. Never supply this output to runtime.
    """
    if key == "resistance_candidate":
        _check_reference_inputs({
            "base_resistance": "number", "flat_reduction": "number",
            "percent_reduction": "ratio", "percent_penetration": "ratio",
            "flat_penetration": "number"}, inputs)
        x = inputs
        # Compare two candidate orders; no stacking assumption for the
        # caller-provided aggregate percentage per stage.
        def pen(shared):
            return shared if shared < 0 else max(0, shared * (1-x["percent_penetration"])-x["flat_penetration"])
        flat_first = x["base_resistance"]-x["flat_reduction"]
        a = flat_first * (1-x["percent_reduction"]) if flat_first >= 0 else flat_first
        b = x["base_resistance"]*(1-x["percent_reduction"])-x["flat_reduction"]
        result = {"flat_reduction_first_shared": a, "flat_reduction_first_effective": pen(a),
                  "percent_reduction_first_shared": b, "percent_reduction_first_effective": pen(b),
                  "actual_order": None, "negative_resistance_game_rule": None}
    elif key == "resistance_damage_candidate":
        _check_reference_inputs({"raw": "number", "resistance_magnitude": "number",
                                 "negative_resistance": "bool", "true_damage": "bool"}, inputs)
        # The resistance curve is a model hypothesis, not an admitted WR rule.
        x = inputs["resistance_magnitude"]
        factor = 1 if inputs["true_damage"] else (2-100/(100+x) if inputs["negative_resistance"] else 100/(100+x))
        result = {"conditional_factor": factor, "conditional_resolved_damage": inputs["raw"]*factor,
                  "actual_damage": None}
    elif key == "bounded_stack_candidate":
        _check_reference_inputs({"existing_stacks": "count", "eligible_new_stacks": "count",
                                 "cap": "count", "amount_per_stack": "ratio"}, inputs)
        if inputs["existing_stacks"] > inputs["cap"]:
            raise ValueError("existing stacks exceed cap")
        n = min(inputs["cap"],inputs["existing_stacks"]+inputs["eligible_new_stacks"])
        result = {"conditional_stacks": n, "conditional_modifier": n*inputs["amount_per_stack"],
                  "actual_same_hit_modifier": None}
    elif key == "bonus_armor_pen_candidate":
        _check_reference_inputs({"reduced_base_armor": "number", "reduced_bonus_armor": "number",
                                 "bonus_pen": "ratio", "total_pen": "ratio", "flat_pen": "number"}, inputs)
        b, x, q, p, f = (inputs[k] for k in ("reduced_base_armor", "reduced_bonus_armor",
                                             "bonus_pen", "total_pen", "flat_pen"))
        # Given explicit nonnegative post-reduction pools, this candidate applies
        # bonus penetration to bonus armor only and total penetration to both.
        # This is not a rule for allocating target shred or negative armor.
        total = b+x
        result = {"shared_after_reduction": total, "bonus_only_ignored": x*q,
                  "conditional_effective_armor": max(0,(b+x*(1-q))*(1-p)-f),
                  "incorrect_total_basis_comparison": max(0,total*(1-q)*(1-p)-f),
                  "actual_order": None, "actual_shred_allocation": None}
    elif key == "redirect_defer_comparison":
        _check_reference_inputs({"eligible_damage": "number", "redirect_ratio": "ratio",
                                 "defer_ratio": "ratio"}, inputs)
        d, r, q = (inputs[k] for k in ("eligible_damage","redirect_ratio","defer_ratio"))
        # Alternative partitions on caller-supplied basis. No second
        # mitigation, shield routing or recipient eligibility inferred.
        result = {"redirect_first": {"redirected": d*r, "deferred": d*(1-r)*q,
                                     "immediate": d*(1-r)*(1-q)},
                  "defer_first": {"redirected": d*(1-q)*r, "deferred": d*q,
                                  "immediate": d*(1-q)*(1-r)},
                  "actual_order": None, "actual_recipient_damage": None}
    elif key == "crit_component":
        _check_reference_inputs({"raw": "number", "multiplier": "number", "eligible": "bool",
                                 "critical": "bool"}, inputs)
        result = {"conditional_raw": inputs["raw"]*(inputs["multiplier"] if inputs["eligible"] and inputs["critical"] else 1)}
    elif key == "attack_frequency":
        _check_reference_inputs({"base": "number", "ratio": "number", "bonus": "number",
                                 "cap": "number"}, inputs)
        uncapped = inputs["base"]+inputs["ratio"]*inputs["bonus"]
        result = {"uncapped": uncapped, "conditional_capped": min(uncapped, inputs["cap"]),
                  "actual_attack_count": None}
    elif key == "eligible_proc_count":
        _check_reference_inputs({"basic_hits": "count", "extra_on_hits": "count",
                                 "eligible_counter_events": "count", "period": "count",
                                 "starting_counter": "count", "ready_limit": "count"}, inputs)
        n, period = inputs["eligible_counter_events"], inputs["period"]
        start = inputs["starting_counter"]
        if not period or start >= period or n > inputs["basic_hits"]+inputs["extra_on_hits"]:
            raise ValueError("invalid explicit counter scenario")
        due = (start+n)//period
        result = {"on_hit_events": inputs["basic_hits"]+inputs["extra_on_hits"],
                  "basic_attack_events": inputs["basic_hits"], "due_if_eligible": due,
                  "conditional_proc_limit": min(due, inputs["ready_limit"]),
                  "actual_recursive_procs": None, "actual_counter_after_cooldown": None}
    elif key == "modifier_comparison":
        _check_reference_inputs({"raw": "number", "first": "ratio", "second": "ratio"}, inputs)
        x, a, b = inputs["raw"], inputs["first"], inputs["second"]
        result = {"strongest_reduction": x*(1-max(a,b)),
                  "additive_reduction": x*max(0,1-a-b),
                  "multiplicative_reduction": x*(1-a)*(1-b),
                  "additive_amplification": x*(1+a+b),
                  "multiplicative_amplification": x*(1+a)*(1+b),
                  "actual_stack_policy": None}
    elif key == "shield_defer_comparison":
        _check_reference_inputs({"eligible_damage": "number", "eligible_shield": "number",
                                 "defer_ratio": "ratio"}, inputs)
        d, s, r = inputs["eligible_damage"], inputs["eligible_shield"], inputs["defer_ratio"]
        absorbed_first = min(d,s)
        remaining = d-absorbed_first
        deferred_first = d*r
        absorbed_after = min(s,d-deferred_first)
        result = {"shield_first": {"absorbed": absorbed_first, "deferred": remaining*r,
                                    "immediate_health_damage": remaining*(1-r)},
                  "defer_first": {"absorbed": absorbed_after, "deferred": deferred_first,
                                   "immediate_health_damage": d-deferred_first-absorbed_after},
                  "actual_order": None}
    elif key == "healing_component":
        _check_reference_inputs({"raw_heal": "number", "amp_multiplier": "number",
                                 "reduction": "ratio", "missing_health": "number"}, inputs)
        raw = inputs["raw_heal"]*inputs["amp_multiplier"]*(1-inputs["reduction"])
        applied = min(raw,inputs["missing_health"])
        result = {"conditional_modified_heal": raw, "conditional_health_restored": applied,
                  "conditional_overheal": raw-applied, "actual_trigger_order": None}
    elif key == "lifesteal_component":
        _check_reference_inputs({"eligible_damage_basis": "number", "ratio": "ratio",
                                 "eligible": "bool"}, inputs)
        result = {"conditional_raw_heal": inputs["eligible_damage_basis"]*inputs["ratio"] if inputs["eligible"] else 0,
                  "actual_damage_basis": None}
    else:
        raise ValueError("unsupported combat reference scenario")
    def finite(v):
        if isinstance(v, dict):
            return all(finite(x) for x in v.values())
        return v is None or math.isfinite(v)
    if not finite(result):
        raise ValueError("nonfinite result")
    return {"scenario": key, "result": result, "status": "conditional_arithmetic_only",
            "current_interaction_admitted": False, "runtime_activation_allowed": False}





COMMUNITY_SINGLE_ITEM_REFERENCES = {
    "catalyst_mana": ("item:catalyst-of-aeons", {"eligible_champion_damage":"number"}, lambda p,x: p["champion_damage_mana_ratio"]*x["eligible_champion_damage"], "raw_mana"),
    "catalyst_heal": ("item:catalyst-of-aeons", {"eligible_mana_spent":"number"}, lambda p,x: min(p["heal_cap_per_cast"],p["mana_spent_heal_ratio"]*x["eligible_mana_spent"]), "raw_heal_per_cast"),
    "sheen_spellblade": ("item:sheen", {"base_ad":"number","eligible_non_structure_hit":"bool"}, lambda p,x: p["base_ad_ratio"]*x["base_ad"] if x["eligible_non_structure_hit"] else 0, "raw_bonus_physical"),
    "trinity_spellblade": ("item:trinity-force", {"base_ad":"number","eligible_non_structure_hit":"bool"}, lambda p,x: p["base_ad_ratio"]*x["base_ad"] if x["eligible_non_structure_hit"] else 0, "raw_bonus_physical"),
    "trinity_movement": ("item:trinity-force", {"eligible_hit":"bool","ranged":"bool"}, lambda p,x: p["flat_movement_speed"]*(p["ranged_multiplier"] if x["ranged"] else 1) if x["eligible_hit"] else 0, "raw_flat_movement_bonus"),
    "spectre_regen_bonus": ("item:spectre-s-cowl", {"eligible_regen_basis":"number","active":"bool"}, lambda p,x: p["bonus_regen_ratio"]*x["eligible_regen_basis"] if x["active"] else 0, "bonus_regen_in_caller_units"),
    "warden_slow_term": ("item:warden-s-mail", {"eligible_attack_speed_basis":"number","active":"bool"}, lambda p,x: p["attack_speed_reduction_ratio"]*x["eligible_attack_speed_basis"] if x["active"] else 0, "isolated_attack_speed_reduction_term"),
}


def community_single_item_catalog(review):
    """Validate a narrow reference-only receipt; no publisher/current admission."""
    data = review.get("community_reference_review")
    if data is None:
        return {}
    if (data["use"] != "internal_minimal_factual_reference_only"
            or data["target_patch"] != "7.3h" or data["release_admitted"] is not False
            or set(data["formula_keys"]) != set(COMMUNITY_SINGLE_ITEM_REFERENCES)):
        raise ValueError("invalid community reference boundary")
    expected = {spec[0] for spec in COMMUNITY_SINGLE_ITEM_REFERENCES.values()}
    rows = {}
    for row in data["rows"]:
        entity = row["entity_id"]
        if (entity not in expected or entity in rows
                or row["source_id"] != "wrstats" or row["source_patch"] != "7.3g"
                or not row["source_locator"].startswith("https://wrstats.app/en/items/")
                or row["crosscheck"]["source_id"] != "wrpocket"
                or not row["crosscheck"]["source_locator"].startswith("https://wrpocket.app/en/items/")
                or row["crosscheck"]["patch"] != "unknown"
                or row["upstream_independence"] != "unresolved"
                or row["map"] != "summoners_rift" or row["mode"] != "standard_balance"
                or row["region"] != "global_reference_not_verified"
                or row["evidence_kind"] != "community_reference"
                or row["current_admission"] is not False):
            raise ValueError("invalid scoped community row")
        for field, value in row["parameters"].items():
            if field == "movement_stacks":
                if value is not False:
                    raise ValueError("movement stacking unsupported")
            else:
                _number(value)
        rows[entity] = row
    if set(rows) != expected:
        raise ValueError("incomplete scoped community coverage")
    return rows


def evaluate_community_single_item_reference(review, key, **inputs):
    if key not in COMMUNITY_SINGLE_ITEM_REFERENCES:
        raise ValueError("unknown community arithmetic reference")
    entity, types, op, output = COMMUNITY_SINGLE_ITEM_REFERENCES[key]
    row = community_single_item_catalog(review).get(entity)
    if row is None:
        raise ValueError("missing scoped community receipt")
    _check_reference_inputs(types, inputs)
    result = op(row["parameters"], inputs)
    if not math.isfinite(result):
        raise ValueError("nonfinite result")
    return {"reference_key":key,"entity_id":entity,"source_patch":row["source_patch"],
            "source_locator":row["source_locator"],"crosscheck":row["crosscheck"],
            "evidence_kind":"community_reference","result":result,"output":output,
            "limitation":row["limitation"],"current_gameplay_verified":False,
            "current_complete_formula":None,"runtime_activation_allowed":False}



def _single_item_publisher_url(patch):
    return ("https://wildrift.leagueoflegends.com/en-us/news/game-updates/"
            "wild-rift-patch-notes-" + ({"7.0": "70", "7.2e": "72e", "5.2": "52"}.get(patch, patch.replace(".", "-"))) + "/")


def single_item_depth_catalog(review, candidate_ids):
    """Supplemental publisher terms, including two candidates outside strict selector."""
    data = review.get("depth_review", {})
    fields = {}
    for row in data.get("publisher_fields", []):
        entity, patch = row["entity_id"], row["source_patch"]
        if (entity not in candidate_ids or (entity, patch) in fields
                or patch not in ("2.4","3.1","4.4","4.4a","4.4b","5.0","5.0a","5.2","6.0","6.2h","6.3","6.3c","7.0","7.0a","7.0d","7.1","7.1e","7.1g","7.2","7.2a","7.2b","7.2c","7.2e","7.3","7.3a","7.3b","7.3d","7.3f","7.3g","7.3h")
                or row["source_locator"] != _single_item_publisher_url(patch)
                or row["source_id"] != "riot_global"
                or row["map"] != "summoners_rift" or row["mode"] != "standard_balance"
                or row["current_admission"] is not False or not row["parameters"]):
            raise ValueError("invalid publisher single item depth reference")
        for value in row["parameters"].values():
            if type(value) is not bool:
                _number(value)
        fields[(entity, patch)] = row
    return fields


SINGLE_ITEM_DEPTH_REFERENCES = {
    "muramana_attack_7_3": ("item:muramana","7.3",{"max_mana":"number"},lambda p,x:p["attack_max_mana_ratio"]*x["max_mana"],"raw_bonus_physical"),
    "muramana_ability_7_3": ("item:muramana","7.3",{"max_mana":"number","ranged":"bool"},lambda p,x:p["ability_ranged_max_mana_ratio" if x["ranged"] else "ability_melee_max_mana_ratio"]*x["max_mana"],"raw_bonus_physical"),
    "manamune_ad_7_3": ("item:manamune","7.3",{"max_mana":"number"},lambda p,x:p["ad_max_mana_ratio"]*x["max_mana"],"bonus_ad"),
    "manamune_charge_7_3": ("item:manamune","7.3",{"eligible_triggers":"count"},lambda p,x:min(p["mana_cap"],p["mana_per_trigger"]*x["eligible_triggers"]),"bonus_mana"),
    "circlet_charge_7_3": ("item:whispering-circlet","7.3",{"eligible_triggers":"count"},lambda p,x:min(p["mana_cap"],p["mana_per_trigger"]*x["eligible_triggers"]),"bonus_mana"),
    "diadem_heal_7_3": ("item:diadem-of-songs","7.3",{"max_mana":"number","eligible":"bool"},lambda p,x:p["heal_max_mana_ratio"]*x["max_mana"] if x["eligible"] else 0,"raw_heal_per_tick"),
    "seraph_shield_term_7_2a": ("item:seraph-s-embrace","7.2a",{"max_mana":"number"},lambda p,x:p["shield_max_mana_ratio"]*x["max_mana"],"raw_shield_coefficient_term"),
    "relic_tribute_gold_7_0": ("item:relic-shield","7.0",{"eligible_consumed_orbs":"count"},lambda p,x:p["gold_per_orb"]*x["eligible_consumed_orbs"],"gold"),
    "sickle_tribute_gold_7_0": ("item:spectral-sickle","7.0",{"eligible_consumed_orbs":"count"},lambda p,x:p["gold_per_orb"]*x["eligible_consumed_orbs"],"gold"),
    "scythe_gold_7_3f": ("item:black-mist-scythe","7.3f",{"eligible_completed_minutes":"count"},lambda p,x:p["gold_per_minute"]*x["eligible_completed_minutes"],"gold"),
    "bulwark_gold_7_3f": ("item:bulwark-of-the-mountain","7.3f",{"eligible_completed_minutes":"count"},lambda p,x:p["gold_per_minute"]*x["eligible_completed_minutes"],"gold"),
    "rabadon_amp_7_2": ("item:rabadon-s-deathcap","7.2",{"eligible_ap_basis":"number"},lambda p,x:p["ap_amp_ratio"]*x["eligible_ap_basis"],"isolated_bonus_ap"),
    "fimbulwinter_shield_7_3": ("item:fimbulwinter","7.3",{"max_mana":"number","multiple_enemy_champions":"bool","ranged":"bool","eligible":"bool"},lambda p,x: (p["shield_base"]+p["shield_mana_ratio"]*x["max_mana"])*(1+p["shield_multiple_enemy_amp"] if x["multiple_enemy_champions"] else 1)*(p["shield_ranged_multiplier"] if x["ranged"] else 1) if x["eligible"] else 0,"raw_shield"),
    "fimbulwinter_health_7_3": ("item:fimbulwinter","7.3",{"max_mana":"number"},lambda p,x:p["max_mana_health_ratio"]*x["max_mana"],"bonus_health"),
    "fimbulwinter_refund_7_3": ("item:fimbulwinter","7.3",{"mana_spent":"number"},lambda p,x:p["mana_refund_ratio"]*x["mana_spent"],"raw_mana_refund"),
    "mejai_kill_4_4": ("item:mejai-s-soulstealer","4.4",{"stacks":"count","ranged":"bool"},lambda p,x:min(p["stack_cap"],bounded(x["stacks"],[0,p["stack_cap"]])+p["ranged_kill" if x["ranged"] else "melee_kill"]),"next_stack_count"),
    "mejai_assist_4_4": ("item:mejai-s-soulstealer","4.4",{"stacks":"count"},lambda p,x:min(p["stack_cap"],bounded(x["stacks"],[0,p["stack_cap"]])+p["assist"]),"next_stack_count"),
    "mejai_death_4_4": ("item:mejai-s-soulstealer","4.4",{"stacks":"count"},lambda p,x:max(0,bounded(x["stacks"],[0,p["stack_cap"]])-p["death_loss"]),"next_stack_count"),
    "mejai_ap_4_4": ("item:mejai-s-soulstealer","4.4",{"stacks":"count"},lambda p,x:p["ap_per_stack"]*bounded(x["stacks"],[0,p["stack_cap"]]),"bonus_ap"),
    "mejai_movement_4_4": ("item:mejai-s-soulstealer","4.4",{"stacks":"count"},lambda p,x:p["movement_ratio"] if bounded(x["stacks"],[0,p["stack_cap"]])>=p["movement_stack_threshold"] else 0,"movement_ratio"),
    "riftmaker_amp_7_2": ("item:riftmaker","7.2",{"eligible_completed_seconds":"count"},lambda p,x:min(p["amp_cap"],p["amp_per_second"]*x["eligible_completed_seconds"]),"isolated_damage_amp_ratio"),
    "riftmaker_ap_7_2": ("item:riftmaker","7.2",{"bonus_health":"number"},lambda p,x:p["ap_bonus_health_ratio"]*x["bonus_health"],"bonus_ap"),
    "blackfire_tick_7_2": ("item:blackfire-torch","7.2",{"ability_power":"number","monster":"bool"},lambda p,x:p["monster_damage_per_second" if x["monster"] else "damage_per_second"]+p["ap_ratio"]*x["ability_power"],"raw_magic_per_second"),
    "blackfire_ap_ratio_7_2": ("item:blackfire-torch","7.2",{"eligible_targets":"count"},lambda p,x:p["ap_per_eligible_target_ratio"]*x["eligible_targets"],"isolated_ap_ratio"),
    "dusk_dawn_damage_7_3": ("item:dusk-and-dawn","7.3",{"base_ad":"number","ability_power":"number","eligible_non_structure_hit":"bool"},lambda p,x:(p["base_ad_damage_ratio"]*x["base_ad"]+p["ap_damage_ratio"]*x["ability_power"]) if x["eligible_non_structure_hit"] else 0,"raw_magic"),
    "dusk_dawn_heal_7_3": ("item:dusk-and-dawn","7.3",{"bonus_health":"number","ability_power":"number","eligible_hit":"bool"},lambda p,x:(p["bonus_health_heal_ratio"]*x["bonus_health"]+p["ap_heal_ratio"]*x["ability_power"]) if x["eligible_hit"] else 0,"raw_heal"),
    "phantom_dancer_movement_7_3": ("item:phantom-dancer","7.3",{"stacks":"count"},lambda p,x:min(p["stack_cap"],x["stacks"])*p["movement_per_stack"],"isolated_movement_ratio"),
    "force_nature_mr_7_3": ("item:force-of-nature","7.3",{"stacks":"count"},lambda p,x:p["max_stack_mr"] if min(p["stack_cap"],x["stacks"])==p["stack_cap"] else 0,"bonus_mr"),
    "phage_move_7_3": ("item:phage","7.3",{"ranged":"bool","eligible_hit":"bool"},lambda p,x:p["movement_speed_ranged" if x["ranged"] else "movement_speed_melee"] if x["eligible_hit"] else 0,"flat_movement_speed"),
}


def evaluate_single_item_depth_reference(review, candidate_ids, key, **inputs):
    if key not in SINGLE_ITEM_DEPTH_REFERENCES:
        raise ValueError("unknown isolated item depth term")
    entity, patch, types, op, output = SINGLE_ITEM_DEPTH_REFERENCES[key]
    row = single_item_depth_catalog(review, candidate_ids).get((entity,patch))
    if row is None:
        raise ValueError("missing exact scoped publisher reference")
    _check_reference_inputs(types,inputs)
    result = op(row["parameters"],inputs)
    if not math.isfinite(result):
        raise ValueError("nonfinite result")
    return {"entity_id":entity,"source_patch":patch,"source_locator":row["source_locator"],
            "reference_key":key,"result":result,"output":output,"limitation":row["limitation"],
            "current_complete_formula":None,"current_shop_legal":None,"runtime_activation_allowed":False}


def residual_recipe_catalog(review, candidate_ids):
    """Scope-preserving review of purchases and upgrades outside ordinary recipes."""
    result={}
    for row in review.get("depth_review",{}).get("residual_recipe_review",{}).get("rows",[]):
        entity=row["entity_id"]
        if (entity not in candidate_ids or entity in result or row["map"]!="summoners_rift"
                or row["mode"]!="standard_balance" or row["current_admission"] is not False
                or row["kind"] not in ("direct_purchase_reference","automatic_upgrade_reference","component_recipe_reference")):
            raise ValueError("invalid residual recipe disposition")
        if row["source_id"]=="riot_global":
            if row["source_locator"]!=_single_item_publisher_url(row["source_patch"]):
                raise ValueError("invalid publisher locator")
        elif row["source_id"]!="wrpocket" or row["source_patch"]!="unknown" or not row["source_locator"].startswith("https://wrpocket.app/en/items"):
            raise ValueError("invalid community locator")
        if row["kind"]=="automatic_upgrade_reference":
            if row["parent_entity_id"] not in candidate_ids or row["parent_entity_id"]==entity or row["trigger_unit"] not in ("quest_gold","bonus_mana") or type(row["threshold"]) is not int or row["threshold"]<=0:
                raise ValueError("invalid upgrade reference")
        else:
            if type(row["price"]) is not int or row["price"]<=0:
                raise ValueError("invalid direct price")
            if row["kind"]=="component_recipe_reference":
                if not row["components"] or any(c["entity_id"] not in candidate_ids or type(c["gold"]) is not int or c["gold"]<=0 for c in row["components"]) or type(row["combine_gold_derived"]) is not int or row["combine_gold_derived"]<0 or sum(c["gold"] for c in row["components"])+row["combine_gold_derived"]!=row["price"]:
                    raise ValueError("invalid component recipe reference")
        result[entity]=row
    return result


def single_item_field_review(projection):
    """Measure references separately from actual per-field completion; never imply absence."""
    from collections import Counter
    rows=[]
    for row in projection["rows"]:
        inherited=row.get("inherited_r2_pointers",{})
        def has(field):
            return inherited.get(field,{}).get("state")=="inherited_reference"
        acquisition=row.get("residual_recipe_reference") or {}
        final=row.get("final_community_reference") or {}
        price=bool("price" in final or "price" in acquisition or row["price_claims"] or has("gold") or any("price" in v["parameters"] for v in row["publisher_depth"]))
        stat_keys={"ad","ap","hp","health","armor","mr","ability_haste","attack_speed_ratio","crit_ratio","mana","movement_speed","movement_speed_ratio","adaptive_ad","adaptive_ap","omnivamp_ratio","lifesteal_ratio","physical_vamp_ratio","flat_armor_penetration","flat_magic_pen","armor_penetration_ratio","magic_pen_ratio","heal_shield_ratio","tenacity_ratio","mana_regen_ratio","base_mana_regen_ratio","health_regen_ratio"}
        stats=bool(final.get("stats") or acquisition.get("stats") or row["stat_claims"] or has("stats") or row["historical_static_modifiers"] or any(stat_keys.intersection(v["parameters"]) for v in row["publisher_depth"]))
        recipe=bool(final.get("components") or acquisition or row["historical_recipe"] or row.get("community_recipe") or has("recipe") or any(v["parameters"].get("no_recipe") is True for v in row["publisher_depth"]))
        effect=bool(final.get("effect") or row["effect_claims"] or row["rule_claim_ids"] or row["community_reference"] or row.get("residual_community_reference") or row.get("integrated_community_reference") or has("effect") or any(set(v["parameters"])-stat_keys-{"price","no_recipe"}-{k for k in v["parameters"] if k.endswith("_removed")} for v in row["publisher_depth"]))
        conflict=bool(row["depth_conflicts"] or row.get("same_patch_stat_disagreements") or any(v["status"]=="conflict" for v in row["effect_claims"]+row["price_claims"]+row["stat_claims"]))
        residual=row.get("residual_depth_review") or {}
        parameters={k for v in row["publisher_depth"] for k in v["parameters"]}
        parameters.update((row.get("community_reference") or {}).get("parameters", {}))
        parameters.update((row.get("residual_community_reference") or {}).get("parameters", {}))
        parameters.update((row.get("integrated_community_reference") or {}).get("parameters", {}))
        parameters.update(final.get("effect", {}))
        effect_fields={v["field"] for v in row["effect_claims"]}
        timing=any(any(t in k for t in ("cooldown","duration","window","interval","period","stack","threshold","cap","delay","charge","seconds","lockout")) for k in parameters|effect_fields)
        exceptions=any(any(t in k for t in ("melee","ranged","monster","minion","structure","excluded","immunity","exclusivity")) for k in parameters|effect_fields)
        rule=bool(row["rule_claim_ids"] or (residual.get("field_claim_ids") or {}).get("effect.rule") or any(x in k for k in final.get("effect", {}) for x in ("trigger", "attack_on", "threshold")))
        fields={"identity_and_availability":"candidate_not_current_shop_verified",
                "price":"reference_only" if price else "missing_reference",
                "complete_stat_set":"historical_full_list_reference" if row.get("historical_stat_snapshots") else ("community_display_list_reference" if final.get("stats") else ("partial_or_inherited_reference" if stats else "missing_reference")),
                "recipe_or_upgrade":acquisition.get("kind","reference_only") if recipe else "missing_or_not_applicable_unresolved",
                "all_effect_components":"partial_or_inherited_reference" if effect else "missing_or_not_applicable_unresolved",
                "activation_and_targets":"partial_rule_reference" if rule else "review_required",
                "timing_and_limits":"partial_parameter_reference" if timing else "review_required",
                "exceptions_and_variants":"partial_parameter_reference" if exceptions else "review_required",
                "patch_continuity":"conflict_or_discontinuity" if conflict else "not_established"}
        rows.append({"entity_id":row["entity_id"],"fields":fields,"complete":False,
                     "source_conflict":conflict})
    counts={field:dict(Counter(row["fields"][field] for row in rows)) for field in rows[0]["fields"]} if rows else {}
    source_counts={}
    for row in projection["rows"]:
        for dim, entry in row.get("source_field_evidence",{}).items():
            counts_for_dim=source_counts.setdefault(dim,Counter())
            counts_for_dim[entry["state"]]+=1
    return {"rows":rows,"counts":counts,"complete_current_items":0,"catalog_candidates":len(rows),
            "source_evidence_counts":{k:dict(v) for k,v in source_counts.items()},
            "runtime_activation_allowed":False}


def residual_single_item_depth_catalog(review, records, receipt, candidate_ids):
    """Validate residual review pointers and minimal community facts; never admit."""
    data = review.get("depth_review", {}).get("residual_depth_pass")
    if not data:
        return {}, {}
    entries = data["rows"]
    original = review["depth_review"]["integrated_depth_pass"]["reviewed_rows"]
    expected = {r["entity_id"] for r in original if not r["publisher_depth_added"]}
    if len(entries) != 45 or {r["entity_id"] for r in entries} != expected or len(expected) != 45:
        raise ValueError("residual single item identity mismatch")
    by_id = {r["id"]: r for r in records}
    out = {}
    for row in entries:
        entity = row["entity_id"]
        if entity not in candidate_ids or row["current_admission"] is not False:
            raise ValueError("invalid residual identity or admission")
        ids = row["strict_publisher_claim_ids"]
        if len(ids) != len(set(ids)) or set(ids) != {cid for group in row["field_claim_ids"].values() for cid in group}:
            raise ValueError("residual duplicate or ungrouped reference")
        for field, group in row["field_claim_ids"].items():
            for cid in group:
                claim = by_id.get(cid)
                scope = receipt["reviewed_claims"].get(cid)
                if (not claim or not scope or scope["map"] != "summoners_rift"
                        or receipt["aliases"].get(claim["entity_id"], claim["entity_id"]) != entity
                        or claim["field"] != field or claim["domain"] != "item"
                        or claim["source_id"] != "riot_global" or claim["mode"] != "standard_balance"
                        or claim["region"] != "global" or claim["value"] is None
                        or patch_order(claim["patch"]) > patch_order("7.3h")
                        or any(scope[k] != claim[k] for k in ("entity_id","patch","field","source_locator"))):
                    raise ValueError("invalid residual publisher reference")
        out[entity] = row
    community = {}
    for row in data["community_rows"]:
        entity = row["entity_id"]
        if (entity not in expected or entity in community or row["source_id"] != "wrpocket"
                or not row["source_locator"].startswith("https://wrpocket.app/en/items/")
                or row["source_patch"] != "unknown" or row["map"] != "summoners_rift"
                or row["mode"] != "standard_balance" or row["current_admission"] is not False
                or row["upstream_independence"] != "unresolved"):
            raise ValueError("invalid residual community reference")
        for value in row["parameters"].values():
            _number(value)
        community[entity] = row
    return out, community


# Normalize base-stat terms only; never fold temporary effects into base stats.
SINGLE_ITEM_STAT_PARAMETERS = {
    "ad":"stats.attack_damage", "ap":"stats.ability_power", "health":"stats.health",
    "hp":"stats.health", "mana":"stats.mana", "armor":"stats.armor", "mr":"stats.magic_resistance",
    "ability_haste":"stats.ability_haste", "attack_speed_ratio":"stats.attack_speed_bonus",
    "crit_ratio":"stats.critical_chance", "movement_speed_ratio":"stats.movement_speed_bonus",
    "movement_speed":"stats.movement_speed_flat", "flat_armor_penetration":"stats.flat_armor_penetration",
    "flat_magic_pen":"stats.flat_magic_penetration", "armor_penetration_ratio":"stats.armor_penetration",
    "magic_pen_ratio":"stats.magic_penetration_ratio", "lifesteal_ratio":"stats.lifesteal",
    "physical_vamp_ratio":"stats.physical_vamp", "omnivamp_ratio":"stats.omnivamp",
    "heal_shield_ratio":"stats.heal_shield_power", "tenacity_ratio":"stats.tenacity",
    "base_mana_regen_ratio":"stats.mana_regen_ratio", "mana_regen_ratio":"stats.mana_regen_ratio",
    "health_regen_ratio":"stats.health_regen_ratio", "adaptive_ad":"stats.adaptive_attack_damage",
    "adaptive_ap":"stats.adaptive_ability_power",
}
SINGLE_ITEM_STAT_REMOVALS = {
    "attack_damage_removed":"stats.attack_damage", "attack_speed_removed":"stats.attack_speed_bonus",
    "ability_haste_removed":"stats.ability_haste", "health_removed":"stats.health",
    "mana_removed":"stats.mana", "armor_removed":"stats.armor", "mr_removed":"stats.magic_resistance",
    "crit_removed":"stats.critical_chance", "movement_speed_removed":"stats.movement_speed_bonus",
    "physical_vamp_removed":"stats.physical_vamp", "omnivamp_removed":"stats.omnivamp",
    "heal_shield_removed":"stats.heal_shield_power", "health_regen_removed":"stats.health_regen_ratio",
}


def integrated_single_item_fields(review, records, receipt, candidate_ids):
    """Validate all-candidate pointer inventory; never admit source data."""
    data=review.get("depth_review",{}).get("integrated_field_pass")
    if not data:
        return {}, {}, {}
    rows=data["rows"]
    if len(rows)!=len(candidate_ids) or {r["entity_id"] for r in rows}!=candidate_ids:
        raise ValueError("integrated single item coverage mismatch")
    by_id={r["id"]:r for r in records}
    entries={}
    for row in rows:
        e=row["entity_id"]
        if row["current_admission"] is not False or row["strict_identity"]!=(e in receipt["catalog_ids"]):
            raise ValueError("invalid integrated item admission")
        ids=row["claim_ids"]
        if len(ids)!=len(set(ids)):
            raise ValueError("duplicate integrated claim")
        for cid in ids:
            claim=by_id.get(cid); scope=receipt["reviewed_claims"].get(cid)
            if (not claim or not scope or scope["map"]!="summoners_rift"
                    or receipt["aliases"].get(claim["entity_id"],claim["entity_id"])!=e
                    or claim["domain"]!="item" or claim["region"]!="global"
                    or claim["mode"]!="standard_balance" or claim["source_id"]!="riot_global"
                    or claim["value"] is None or patch_order(claim["patch"])>patch_order("7.3h")
                    or any(scope[k]!=claim[k] for k in ("entity_id","patch","field","source_locator"))):
                raise ValueError("invalid integrated source pointer")
        entries[e]=row
    snapshots={}
    for row in data["source_stat_snapshots"]:
        e,patch=row["entity_id"],row["source_patch"]
        if (e not in entries or row["current_admission"] is not False
                or row["source_locator"]!=_single_item_publisher_url(patch)
                or not row["fields"] or len(row["fields"])!=len(set(row["fields"]))
                or any(f not in SINGLE_ITEM_STAT_PARAMETERS.values() for f in row["fields"])):
            raise ValueError("invalid historical stat snapshot")
        snapshots.setdefault(e,[]).append(row)
    communities={}
    for row in data["community_rows"]:
        e=row["entity_id"]
        if (e not in entries or e in communities or row["source_id"]!="wrpocket"
                or not row["source_locator"].startswith("https://wrpocket.app/")
                or row["source_patch"]!="unknown" or row["map"]!="summoners_rift"
                or row["mode"]!="standard_balance" or row["current_admission"] is not False
                or row["upstream_independence"]!="unresolved"):
            raise ValueError("invalid integrated community source")
        for value in row["parameters"].values():
            if type(value) is not bool:
                _number(value)
        communities[e]=row
    return entries,snapshots,communities


def single_item_stat_history(row, records_by_id):
    """Normalize and deduplicate historical stat claims; never combine patches."""
    groups={}
    def add(field,patch,source,locator,state,value,reference):
        key=(field,patch,source,locator,state,value)
        groups.setdefault(key,set()).add(reference)
    for cid in (row.get("integrated_field_review") or {}).get("claim_ids",[]):
        claim=records_by_id[cid]
        if claim["field"].startswith("stats.") and type(claim["value"]) in (int,float):
            add(claim["field"],claim["patch"],claim["source_id"],claim["source_locator"],"reported_value",claim["value"],cid)
    for ref in row["publisher_depth"]:
        for k,v in ref["parameters"].items():
            if k in SINGLE_ITEM_STAT_PARAMETERS and type(v) in (int,float):
                add(SINGLE_ITEM_STAT_PARAMETERS[k],ref["source_patch"],ref["source_id"],ref["source_locator"],"reported_value",v,"publisher_depth:"+k)
            elif k in SINGLE_ITEM_STAT_REMOVALS and v is True:
                add(SINGLE_ITEM_STAT_REMOVALS[k],ref["source_patch"],ref["source_id"],ref["source_locator"],"removed",None,"publisher_depth:"+k)
    for ref in row["historical_static_modifiers"]:
        add(ref["field"],ref["source_patch"],"riot_global",ref["source_locator"],"reported_value",ref["value"],"static_modifier:"+ref["field"])
    for kind in ("residual_recipe_reference",):
        ref=row.get(kind) or {}
        for k,v in ref.get("stats",{}).items():
            if k in SINGLE_ITEM_STAT_PARAMETERS and type(v) in (int,float):
                add(SINGLE_ITEM_STAT_PARAMETERS[k],ref["source_patch"],ref["source_id"],ref["source_locator"],"reported_value",v,kind+":"+k)
    return [{"field":f,"source_patch":p,"source_id":s,"source_locator":loc,"state":state,
             "value":value,"references":sorted(ids),"current_admission":False}
            for (f,p,s,loc,state,value),ids in sorted(groups.items(),key=lambda kv:repr(kv[0]))]


def single_item_stat_disagreements(history):
    groups={}
    for ref in history:
        if ref["source_id"]=="riot_global":
            groups.setdefault((ref["field"],ref["source_patch"]),[]).append(ref)
    out=[]
    for (field,patch),refs in sorted(groups.items()):
        values={0 if x["state"]=="removed" else x["value"] for x in refs}
        if len(values)>1:
            out.append({"field":field,"source_patch":patch,"candidate_values":sorted(values),
                        "references":sorted({r for x in refs for r in x["references"]}),
                        "status":"same_patch_disagreement","current_admission":False})
    return out


def validate_item_stat_snapshots(row):
    """A full-list reference must actually resolve all listed values at that source patch."""
    history=row["normalized_publisher_stat_history"]
    for snapshot in row["historical_stat_snapshots"]:
        known={x["field"] for x in history if x["source_patch"]==snapshot["source_patch"]
               and x["source_id"]=="riot_global" and x["source_locator"]==snapshot["source_locator"]
               and x["state"]=="reported_value"}
        if not set(snapshot["fields"]) <= known:
            raise ValueError("unresolved historical stat snapshot: "+row["entity_id"])


def single_item_source_field_evidence(row, records_by_id):
    """Collect specific source pointers for the nine review dimensions.

    A pointer establishes a reviewable reference only. A missing or partial source
    never proves passive absence, exact continuity, or complete mechanics.
    """
    fields={name:[] for name in ("identity_and_availability","price","complete_stat_set",
                "recipe_or_upgrade","all_effect_components","activation_and_targets",
                "timing_and_limits","exceptions_and_variants","patch_continuity")}
    def put(key, source):
        fields[key].append(source)
    def classify_field(field, ref):
        if field=="price": put("price",ref)
        elif field=="recipe": put("recipe_or_upgrade",ref)
        elif field.startswith("stats."): put("complete_stat_set",ref)
        elif field.startswith("effect."):
            if field=="effect.purchase_exclusivity":
                put("exceptions_and_variants",ref)
                put("recipe_or_upgrade",ref)
                return
            put("all_effect_components",ref)
            if field=="effect.rule":
                put("activation_and_targets",ref)
            if any(k in field for k in ("duration","cooldown","delay","window","period","cap","stack","threshold","interval","charge")):
                put("timing_and_limits",ref)
            if any(k in field for k in ("target","melee","ranged","monster","minion","structure","immunity","exclusivity","natural_crit_true_damage_branch","crit_cooldown_reduction_replaces_normal")):
                put("exceptions_and_variants",ref)
    for cid in (row.get("integrated_field_review") or {}).get("claim_ids",[]):
        claim=records_by_id[cid]
        field=claim["field"]
        if field=="effect.rule" and isinstance(claim["value"],dict) and str(claim["value"].get("trigger","")).lower()=="purchase equipment":
            put("exceptions_and_variants",{"claim_id":cid,"field":field})
            put("recipe_or_upgrade",{"claim_id":cid,"field":field})
        else:
            classify_field(field,{"claim_id":cid,"field":field})
    for ref in row["publisher_depth"]:
        for k in ref["parameters"]:
            pointer={"source_patch":ref["source_patch"],"source_locator":ref["source_locator"],"parameter":k}
            if k in SINGLE_ITEM_STAT_PARAMETERS or k in SINGLE_ITEM_STAT_REMOVALS:
                put("complete_stat_set",pointer)
            elif k=="price":
                put("price",pointer)
            elif k=="no_recipe":
                put("recipe_or_upgrade",pointer)
            else:
                classify_field("effect."+k,pointer)
                if "trigger" in k or "recipient" in k:
                    put("activation_and_targets",pointer)
    for kind in ("community_reference","residual_community_reference","integrated_community_reference"):
        ref=row.get(kind) or {}
        for k in ref.get("parameters",{}):
            pointer={"source_patch":ref["source_patch"],"source_locator":ref["source_locator"],"parameter":k}
            if k in SINGLE_ITEM_STAT_PARAMETERS:
                put("complete_stat_set",pointer)
            else:
                classify_field("effect."+k,pointer)
    for kind in ("historical_recipe","community_recipe","residual_recipe_reference"):
        ref=row.get(kind)
        if ref:
            put("recipe_or_upgrade",{"reference":kind,"source_patch":ref["source_patch"],"source_locator":ref["source_locator"]})
            if "price" in ref or "total_gold" in ref:
                put("price",{"reference":kind,"source_patch":ref["source_patch"],"source_locator":ref["source_locator"]})
    for ref in row["historical_stat_snapshots"]:
        put("complete_stat_set",{"reference":"historical_full_list","source_patch":ref["source_patch"],"source_locator":ref["source_locator"]})
    for ref in row["depth_conflicts"]:
        put("patch_continuity",{"reference":"source_conflict","field":ref["field"]})
        cross = ref.get("community_crosscheck")
        if cross:
            for k in cross["parameters"]:
                pointer={"source_patch":cross["source_patch"],"source_locator":cross["source_locator"],"parameter":k}
                classify_field("effect."+k,pointer)
                if any(t in k for t in ("health_ratio", "hit_count", "range_units", "mana_spent", "threshold")):
                    put("activation_and_targets",pointer)
            put("patch_continuity",{"reference":"conflict_community_crosscheck",
                                     "source_patch":cross["source_patch"],"source_locator":cross["source_locator"]})
    for ref in row["same_patch_stat_disagreements"]:
        put("patch_continuity",{"reference":"same_patch_conflict","field":ref["field"],"source_patch":ref["source_patch"]})
    put("identity_and_availability",{"reference":"catalog_candidate","strict_identity":row["strict_identity"]})
    result={}
    for name, refs in fields.items():
        unique={json.dumps(x,sort_keys=True):x for x in refs}
        result[name]={"references":[unique[k] for k in sorted(unique)],
                      "state":"source_reference_partial" if unique else "no_explicit_reference_in_reviewed_corpus",
                      "current_admission":False}
    return result


def single_item_profiles(records, demand, review):
    """Join existing evidence pointers for each single-item candidate, without admission."""
    if (review["target_patch"], review["map"], review["mode"], review["region"]) != (
            "7.3h", "summoners_rift", "standard_balance", "global"):
        raise ValueError("single item review is scoped to standard 7.3h research")
    receipt = current_receipt(demand)
    follow = demand["item_rift_scope_followup"]
    candidates = {r["entity_id"]: r for r in follow["catalog_candidates"]}
    strict = set(receipt["catalog_ids"])
    catalog = rule_quantitative_catalog(records, demand)
    triage = {r["entity_id"]: r for r in follow["quantitative_rule_expansion"]["remaining_candidate_triage"]}
    latest = {}
    for row in latest_field_candidates(records, receipt, "7.3h"):
        latest.setdefault(row["entity_id"], []).append(row)
    rules = {}
    for cid, row in catalog["rules"].items():
        if patch_order(row["record"]["patch"]) <= patch_order("7.3h"):
            rules.setdefault(row["entity_id"], []).append(cid)
    deltas = {}
    for row in patch_delta_candidates(records, demand)["rows"]:
        deltas.setdefault(row["entity_id"], []).append(row)
    recipes = {}
    for row in review["recipes"]:
        entity = row["entity_id"]
        if (entity not in strict or entity in recipes or row["source_patch"] not in ("7.2","7.3")
            or row["current_admission"] is not False
            or row["source_locator"] != _single_item_publisher_url(row["source_patch"])
            or not row["components"]
            or any(c["entity_id"] not in strict or type(c["gold"]) is not int or c["gold"] <= 0 for c in row["components"])
            or type(row["combine_gold"]) is not int or row["combine_gold"] < 0
            or sum(c["gold"] for c in row["components"]) + row["combine_gold"] != row["total_gold"]):
            raise ValueError("invalid historical recipe")
        recipes[entity] = row
    community_recipes = {}
    for row in review.get("depth_review", {}).get("community_recipe_rows", []):
        entity = row["entity_id"]
        if (entity not in strict or entity in community_recipes or row["source_patch"] != "7.3g"
            or row["source_id"] != "wrstats" or not row["source_locator"].startswith("https://wrstats.app/en/items/")
            or row["map"] != "summoners_rift" or row["mode"] != "standard_balance" or row["current_admission"] is not False
            or not row["components"] or any(c["entity_id"] not in strict or type(c["gold"]) is not int or c["gold"] <= 0 for c in row["components"])
            or type(row["combine_gold"]) is not int or row["combine_gold"] < 0
            or sum(c["gold"] for c in row["components"]) + row["combine_gold"] != row["total_gold"]):
            raise ValueError("invalid scoped community recipe")
        community_recipes[entity] = row
    modifiers = {}
    for row in review["static_modifiers"]:
        if (row["entity_id"] not in strict or row["source_patch"] != "7.3"
                or row["current_admission"] is not False or row["unit"] != "ratio"
                or row["source_locator"] != "https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/"
                or not row["field"].startswith("stats.")):
            raise ValueError("invalid historical stat modifier")
        bounded(row["value"], [0, 1])
        modifiers.setdefault(row["entity_id"], []).append(row)
    residual = {r["entity_id"]: r for r in review["residual_effects"]}
    expected_residual = {e for e, r in triage.items() if r["disposition"] == "unresolved_effect_source"}
    if set(residual) != expected_residual or any(
            r["coefficient_admitted"] is not False or r["current_admission"] is not False
            for r in residual.values()):
        raise ValueError("residual effect scope mismatch")
    community = community_single_item_catalog(review)
    residual_recipes = residual_recipe_catalog(review, set(candidates))
    depth = single_item_depth_catalog(review, set(candidates))
    residual_depth, residual_community = residual_single_item_depth_catalog(review, records, receipt, set(candidates))
    integrated, snapshots, integrated_community = integrated_single_item_fields(review, records, receipt, set(candidates))
    conflicts = review.get("depth_review", {}).get("source_conflicts", [])
    for conflict in conflicts:
        ref = conflict.get("community_crosscheck")
        if ref:
            if (conflict["entity_id"] not in candidates
                    or ref["source_id"] != "wrstats"
                    or ref["source_locator"] != "https://wrstats.app/en/items/" + conflict["entity_id"].removeprefix("item:")
                    or ref["source_patch"] not in ("7.3g", "7.3h")
                    or ref["map"] != "summoners_rift" or ref["mode"] != "standard_balance"
                    or ref["region"] != "global_reference_not_verified"
                    or ref["upstream_independence"] != "unresolved"
                    or ref["current_admission"] is not False or not ref["parameters"]):
                raise ValueError("invalid conflict community crosscheck")
            for value in ref["parameters"].values():
                _number(value)
    records_by_id = {r["id"]: r for r in records}
    rows = []
    for item in catalog["items"]:
        entity = item["entity_id"]
        fields = latest.get(entity, [])
        row = {
            "entity_id": entity,
            "strict_identity": entity in strict,
            "catalog_disposition": candidates[entity]["status"],
            "effect_disposition": ("quantitative_reference" if item["has_quantitative_reference"]
                                   else triage[entity]["disposition"]),
            "price_claims": [x for x in fields if x["field"] == "price"],
            "stat_claims": [x for x in fields if x["field"].startswith("stats.")],
            "effect_claims": [x for x in fields if x["field"].startswith("effect.")],
            "rule_claim_ids": sorted(rules.get(entity, [])),
            "arithmetic_keys": sorted(set(item["legacy_keys"] + item["composite_keys"]
                                         + item["rule_composite_keys"] + item["staged_composite_keys"])),
            "staged_reference_locators": sorted({r["source_locator"] for r in item["staged_references"]}),
            "delta_references": deltas.get(entity, []),
            "historical_recipe": recipes.get(entity),
            "residual_recipe_reference": residual_recipes.get(entity),
            "community_recipe": community_recipes.get(entity),
            "historical_static_modifiers": modifiers.get(entity, []),
            "unresolved_effect": residual.get(entity),
            "community_reference": community.get(entity),
            "residual_depth_review": residual_depth.get(entity),
            "residual_community_reference": residual_community.get(entity),
            "integrated_field_review": integrated.get(entity),
            "historical_stat_snapshots": snapshots.get(entity, []),
            "integrated_community_reference": integrated_community.get(entity),
            "publisher_depth": [v for (e,p),v in depth.items() if e == entity],
            "depth_arithmetic_keys": sorted(k for k, spec in SINGLE_ITEM_DEPTH_REFERENCES.items() if spec[0] == entity and (entity,spec[1]) in depth),
            "depth_conflicts": [v for v in conflicts if v["entity_id"] == entity],
            "community_arithmetic_keys": sorted(key for key, spec in COMMUNITY_SINGLE_ITEM_REFERENCES.items()
                                                if spec[0] == entity and entity in community),
            "has_any_quantitative_reference": item["has_quantitative_reference"] or entity in community,
            "current_shop_legal": None,
            "current_complete_formula": None,
            "current_passive_absent_confirmed": False,
        }
        row["normalized_publisher_stat_history"] = single_item_stat_history(row, records_by_id)
        row["same_patch_stat_disagreements"] = single_item_stat_disagreements(row["normalized_publisher_stat_history"])
        validate_item_stat_snapshots(row)
        row["source_field_evidence"] = single_item_source_field_evidence(row, records_by_id)
        row["deduplicated_source_index"] = single_item_source_index(row, records_by_id)
        rows.append(row)
    if len(rows) != len(candidates) or {r["entity_id"] for r in rows} != set(candidates):
        raise ValueError("catalog coverage mismatch")
    return {"target_patch":"7.3h", "map":"summoners_rift", "mode":"standard_balance",
            "rows":rows, "runtime_activation_allowed":False}



# Inherited stat vocabulary: pointers and unit transformations only, no raw export.
# Adaptive AD and AP are alternate candidates, never summed.
ITEM_INHERITED_STAT_FIELDS = {
    "hp": ("stats.health", "health", 1),
    "mr": ("stats.magic_resistance", "resistance", 1),
    "haste": ("stats.ability_haste", "haste", 1),
    "armor": ("stats.armor", "resistance", 1),
    "ap": ("stats.ability_power", "ability_power", 1),
    "mana": ("stats.mana", "resource", 1),
    "as": ("stats.attack_speed_bonus", "ratio", 0.01),
    "ms": ("stats.movement_speed_flat", "movement_speed", 1),
    "ad": ("stats.attack_damage", "damage", 1),
    "lifesteal": ("stats.lifesteal", "ratio", 0.01),
    "flatArmorPen": ("stats.flat_armor_penetration", "penetration", 1),
    "manaRegen": ("stats.mana_regen_ratio", "ratio", 0.01),
    "flatMagicPen": ("stats.flat_magic_penetration", "penetration", 1),
    "tenacity": ("stats.tenacity", "ratio", 0.01),
    "msPct": ("stats.movement_speed_bonus", "ratio", 0.01),
    "magicPenPct": ("stats.magic_penetration_ratio", "ratio", 0.01),
    "healShield": ("stats.heal_shield_power", "ratio", 0.01),
    "omnivamp": ("stats.omnivamp", "ratio", 0.01),
    "crit": ("stats.critical_chance", "ratio", 0.01),
    "armorPenPct": ("stats.armor_penetration", "ratio", 0.01),
    "adaptiveAD": ("stats.adaptive_attack_damage", "damage", 1),
    "adaptiveAP": ("stats.adaptive_ability_power", "ability_power", 1),
}


def normalized_inherited_item_stat_pointers(k, p, manifest, entity, index):
    hit = index.get(entity)
    if hit is None:
        return []
    i, path = hit
    from tools.r2_local_reader import inherited_query
    stats = p["items"][path[-1]].get("stats", {})
    unknown = set(stats) - set(ITEM_INHERITED_STAT_FIELDS)
    if unknown:
        raise ValueError("unmapped inherited item stat keys: " + repr(sorted(unknown)))
    rows = []
    for raw_key in sorted(stats):
        field, unit, factor = ITEM_INHERITED_STAT_FIELDS[raw_key]
        pointer = inherited_query(k, p, manifest, entity, "stats." + raw_key, _index=index)
        value = pointer.pop("numeric_value")
        if pointer["state"] != "inherited_reference" or type(value) not in (int, float) or not math.isfinite(value) or value < 0:
            raise ValueError("invalid inherited item stat")
        rows.append({"field": field, "unit": unit, "raw_key": raw_key, "scale": factor,
                     "pointer": pointer, "adaptive_alternative": raw_key in ("adaptiveAD", "adaptiveAP"),
                     "current_admission": False})
    return rows


def single_item_source_index(row, records_by_id):
    """Deduplicate source references without dropping historical claim IDs."""
    groups = {}
    def add(source, locator, patch, claim):
        if not locator:
            return
        key = (source or "unknown", locator, patch or "unknown")
        groups.setdefault(key, set()).add(claim)
    claim_ids = set(row["rule_claim_ids"])
    claim_ids.update((row.get("residual_depth_review") or {}).get("strict_publisher_claim_ids", []))
    claim_ids.update((row.get("integrated_field_review") or {}).get("claim_ids", []))
    for claim in row["price_claims"] + row["stat_claims"] + row["effect_claims"]:
        claim_ids.update(claim["history_claim_ids"])
    for claim_id in sorted(claim_ids):
        claim = records_by_id.get(claim_id)
        if claim is not None:
            add(claim["source_id"], claim["source_locator"], claim["patch"], claim_id)
    for ref in row["publisher_depth"]:
        add(ref["source_id"], ref["source_locator"], ref["source_patch"], "publisher_depth")
    for key in ("historical_recipe", "community_recipe", "residual_recipe_reference", "community_reference", "residual_community_reference", "integrated_community_reference"):
        ref = row.get(key)
        if ref:
            add(ref.get("source_id", "riot_global"), ref.get("source_locator"), ref.get("source_patch", "unknown"), key)
            cross = ref.get("crosscheck")
            if cross:
                add(cross["source_id"], cross["source_locator"], cross.get("patch"), key + "_crosscheck")
    for ref in row["depth_conflicts"]:
        cross = ref.get("community_crosscheck")
        if cross:
            add(cross["source_id"], cross["source_locator"], cross["source_patch"], "conflict_community_crosscheck")
    for ref in row["historical_static_modifiers"]:
        add("riot_global", ref["source_locator"], ref["source_patch"], ref["field"])
    return [{"source_id": s, "source_locator": loc, "source_patch": patch, "references": sorted(claims)}
            for (s, loc, patch), claims in sorted(groups.items())]


def inherited_item_recipe_arithmetic(pack, pointer):
    """Validate verified pinned recipe arithmetic, returning pointers/status only."""
    if pointer["state"] != "inherited_reference":
        return None
    loc = pointer["locator"]
    if len(loc) != 3 or loc[0] != "items" or loc[2] != "recipe":
        return None
    name = loc[1]
    recipe = pack.get("combat", {}).get("recipes", {}).get(name)
    if not recipe:
        return None
    item = pack["items"][name]
    parts, combine, total = recipe.get("parts"), recipe.get("combine"), recipe.get("gold")
    costs = [pack["items"].get(part, {}).get("gold") for part in parts] if isinstance(parts, list) else []
    valid = (bool(costs) and parts == item.get("recipe") and type(combine) is int and combine >= 0
             and type(total) is int and total > 0 and item.get("gold") == total
             and all(type(c) is int and c > 0 for c in costs) and sum(costs) + combine == total)
    return {"source_blob": pointer["source_blob"], "source_path": pointer["source_path"],
            "locator": ["combat", "recipes", name], "source_patch": recipe.get("patch"),
            "arithmetic_valid": bool(valid), "current_admission": False,
            "scope": "verified_pinned_inherited_arithmetic_not_current_shop_price"}


def single_item_inherited_profiles(projection, source_root):
    """Attach exact original R2 pointers, not raw values or a persisted copy."""
    from tools.r2_local_reader import (read_originals, check_audit, inherited_index,
                                      inherited_query, MANIFEST, ROOT)
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    audit = json.loads((ROOT/"baseline/r2_structural_audit.json").read_text(encoding="utf-8"))
    k, p = read_originals(source_root, manifest)
    check_audit(k, p, audit, manifest)
    index = inherited_index(k, p)
    rows = []
    for row in projection["rows"]:
        entity = row["entity_id"]
        pointers = {}
        for field in ("gold", "stats", "recipe", "effect", "category"):
            hit = inherited_query(k, p, manifest, entity, field, _index=index)
            pointers[field] = {key: value for key, value in hit.items() if key != "numeric_value"}
        evidence={key:{**value,"references":list(value["references"])} for key,value in row["source_field_evidence"].items()}
        for field, dimension in (("gold","price"),("stats","complete_stat_set"),("recipe","recipe_or_upgrade"),("effect","all_effect_components"),("category","identity_and_availability")):
            if pointers[field]["state"]=="inherited_reference":
                evidence[dimension]["references"].append({"reference":"inherited_r2","pointer":pointers[field]})
                if evidence[dimension]["state"]=="no_explicit_reference_in_reviewed_corpus":
                    evidence[dimension]["state"]="inherited_reference_only"
        recipe_arithmetic = inherited_item_recipe_arithmetic(p, pointers["recipe"])
        if recipe_arithmetic:
            evidence["recipe_or_upgrade"]["references"].append({"reference": "inherited_recipe_arithmetic",
                                                                "pointer": recipe_arithmetic})
        rows.append({**row, "inherited_r2_pointers":pointers, "source_field_evidence":evidence,
                     "inherited_recipe_arithmetic": recipe_arithmetic,
                     "normalized_inherited_stat_pointers": normalized_inherited_item_stat_pointers(k, p, manifest, entity, index)})
    result = {**projection, "rows":rows, "inherited_baseline":"7.3g", "inherited_values_exported":False}
    result["field_review"] = single_item_field_review(result)
    return result


def inherited_trinity_spellblade_reference(source_root, *, base_ad, eligible_hit):
    """One inherited 7.3g component only; no current or structural target inference."""
    from tools.r2_local_reader import read_originals, check_audit, inherited_query, MANIFEST, ROOT
    _number(base_ad)
    if type(eligible_hit) is not bool:
        raise ValueError("eligibility must be explicit")
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    audit = json.loads((ROOT/"baseline/r2_structural_audit.json").read_text(encoding="utf-8"))
    k, p = read_originals(source_root, manifest)
    check_audit(k, p, audit, manifest)
    hit = inherited_query(k, p, manifest, "item:trinity-force", "effect")
    if (hit["state"] != "inherited_reference"
            or hit["source_blob"] != "daeb85e3e815c2e2d6a00bb7e3261c692064c8ee"):
        raise ValueError("pinned inherited effect missing")
    effect = p["items"][hit["locator"][1]]["effect"]
    if not isinstance(effect, str) or "Spellblade" not in effect:
        raise ValueError("inherited effect changed")
    match = re.search(r"(?<![0-9])([0-9]+(?:[.][0-9]+)?)% base AD", effect)
    if not match:
        raise ValueError("inherited base AD term absent")
    result = float(match.group(1))/100 * base_ad if eligible_hit else 0
    if not math.isfinite(result):
        raise ValueError("nonfinite result")
    return {"entity_id":"item:trinity-force", "reference_key":"trinity_spellblade_r2",
            "result":result, "output":"raw_bonus_physical_non_structure_candidate",
            "source":{key:value for key,value in hit.items() if key != "numeric_value"},
            "limitation":"Caller establishes eligible hit; no current cooldown, target multiplier, mitigation or procurement legality.",
            "current_gameplay_verified":False, "runtime_activation_allowed":False}



def apply_single_item_static_closure(projection, review, closure):
    """Join the bounded documentary disposition without promoting current facts."""
    if (closure["target_patch"], closure["map"], closure["mode"]) != (
            "7.3h", "summoners_rift", "standard_balance"):
        raise ValueError("invalid closure scope")
    if (type(closure["static_review_closed"]) is not bool or closure["empirical_deferred"] is not True
            or any(closure[k] is not False for k in ("all_source_fields_closed",
                    "current_admission", "runtime_activation_allowed", "release_admitted"))):
        raise ValueError("invalid closure admission")
    reopened = closure.get("reopened")
    if not closure["static_review_closed"] and (not reopened
            or reopened["prior_bounded_review_closed"] is not True
            or reopened["current_admission"] is not False):
        raise ValueError("reopened documentary work requires prior receipt")
    groups = {}
    for row in review["depth_review"]["integrated_field_pass"]["rows"]:
        groups.setdefault(row["effect_reference_disposition"], []).append(row["entity_id"])
    if {k: sorted(v) for k,v in closure["candidate_groups"].items()} != {
            k: sorted(v) for k,v in groups.items()}:
        raise ValueError("closure candidate mismatch")
    expected = {(r["entity_id"], r["field"]) for r in review["depth_review"]["source_conflicts"]}
    conflict_index = {}
    for row in closure["conflict_dispositions"]:
        key = (row["entity_id"], row["field"])
        if key not in expected or key in conflict_index or row["current_admission"] is not False or not row["disposition"]:
            raise ValueError("invalid closure conflict")
        conflict_index[key] = row
    if set(conflict_index) != expected:
        raise ValueError("incomplete closure conflict disposition")
    ids = {r["entity_id"] for r in projection["rows"]}
    refs = {}
    for ref in closure["additional_references"]:
        e = ref["entity_id"]
        if (e not in ids or e in refs or ref["source_id"] != "wrstats"
                or not ref["source_locator"].startswith("https://wrstats.app/en/items/")
                or ref["source_patch"] not in ("7.3g","7.3h")
                or ref["map"] != "summoners_rift" or ref["mode"] != "standard_balance"
                or ref["upstream_independence"] != "unresolved" or ref["current_admission"] is not False):
            raise ValueError("invalid scoped closure reference")
        no_recipe = ref.get("recipe_kind") == "no_recipe"
        if no_recipe:
            publisher = next(r for r in projection["rows"] if r["entity_id"] == e)["publisher_depth"]
            if (ref["components"] != [] or type(ref["price"]) is not int
                    or ref["price"] <= 0 or type(ref["combine_gold"]) is not int
                    or ref["combine_gold"] != 0
                    or not any(p["parameters"].get("no_recipe") is True for p in publisher)):
                raise ValueError("invalid closure no-recipe reference")
        elif (not ref["components"] or type(ref["price"]) is not int or type(ref["combine_gold"]) is not int
                or ref["combine_gold"] < 0 or any(c["entity_id"] not in ids or type(c["gold"]) is not int
                    or c["gold"] <= 0 for c in ref["components"])
                or sum(c["gold"] for c in ref["components"]) + ref["combine_gold"] != ref["price"]):
            raise ValueError("invalid closure acquisition arithmetic")
        for key in ("stats","effect"):
            for value in ref[key].values():
                if type(value) is not bool:
                    _number(value)
        refs[e] = ref
    rows = []
    for row in projection["rows"]:
        entity = row["entity_id"]
        ref = refs.get(entity)
        evidence = {key: {**value, "references": list(value["references"])}
                    for key, value in row["source_field_evidence"].items()}
        index = [{**v, "references": list(v["references"])} for v in row["deduplicated_source_index"]]
        if ref:
            def put(dim, field):
                pointer = {"reference": "final_community_reference", "source_id": ref["source_id"],
                           "source_locator": ref["source_locator"], "source_patch": ref["source_patch"], "field": field}
                if pointer not in evidence[dim]["references"]:
                    evidence[dim]["references"].append(pointer)
                if evidence[dim]["state"] == "no_explicit_reference_in_reviewed_corpus":
                    evidence[dim]["state"] = "source_reference_partial"
            put("identity_and_availability", "item_card_identity")
            put("price", "price")
            put("recipe_or_upgrade", "no_recipe" if ref.get("recipe_kind") == "no_recipe" else "recipe")
            for key in ref["stats"]:
                put("complete_stat_set", key)
            for key in ref["effect"]:
                put("all_effect_components", key)
                if any(x in key for x in ("trigger", "attack_on", "threshold", "damage_scope", "recipient", "target")):
                    put("activation_and_targets", key)
                if any(x in key for x in ("seconds", "cap", "threshold", "cooldown", "duration")):
                    put("timing_and_limits", key)
                if any(x in key for x in ("target", "champion", "monster", "scope", "lockout", "blocked", "excluded", "excludes", "disabled", "immunity", "untargetable", "while_dead", "repeat_recipient", "ranged", "structure")):
                    put("exceptions_and_variants", key)
            put("patch_continuity", "site_patch_label_only")
            group = next((v for v in index if (v["source_id"], v["source_locator"], v["source_patch"]) ==
                          (ref["source_id"], ref["source_locator"], ref["source_patch"])), None)
            if group is None:
                group = {k: ref[k] for k in ("source_id", "source_locator", "source_patch")}
                group["references"] = []
                index.append(group)
            group["references"] = sorted(set(group["references"] + ["final_community_reference"]))
        rows.append({**row, "source_field_evidence": evidence, "deduplicated_source_index": index,
                     "static_conflict_dispositions": [v for (e,_),v in conflict_index.items() if e == entity],
                     "final_community_reference": refs.get(entity),
                     "static_review_disposition": row["integrated_field_review"]["effect_reference_disposition"]})
    return {**projection, "rows": rows, "bounded_static_review_closed": closure["static_review_closed"],
            "all_source_fields_closed": False, "static_review_limitations": closure["remaining_policy"]}



def owner_items2_documentary(intake, records, receipt, entity=None, field=None):
    """Read Items 2 evidence in place; never select it as an exact-scope claim."""
    if (intake["source_id"] != "client_observations"
            or intake["counts"]["pending"] != 0
            or intake["counts"]["canonical_admissions"] != 0
            or intake["patch"] is not None or intake["mode"] is not None):
        raise ValueError("Items 2 documentary scope mismatch")
    locators = {x["id"] for x in intake["files"] + intake["direct_owner_attachments"]}
    claims = {x["id"]: x for x in records}
    rows = []
    seen = set()
    for item in intake["observations"]:
        ident = item["identity_candidate"]
        eid = ident["entity_id"]
        canonical = receipt["aliases"].get(eid, eid)
        if canonical in seen or ident["canonical_admission"] is not False:
            raise ValueError("duplicate or admitted Items 2 identity")
        seen.add(canonical)
        if not item["source_file_ids"] or not set(item["source_file_ids"]) <= locators:
            raise ValueError("missing Items 2 source locator")
        in_catalog = canonical in receipt["catalog_ids"]
        if ident["strict_receipt_catalog"] != in_catalog:
            raise ValueError("Items 2 historical catalog boundary changed; review required")
        fields = {}
        for comparison in item["ledger_field_comparison"]:
            key = comparison["field"]
            if key in fields:
                raise ValueError("duplicate Items 2 field")
            value = item
            for part in comparison["observation_pointer"].split("."):
                value = value[part]
            if type(value) not in (int, float):
                raise ValueError("non-numeric Items 2 field")
            for group, equal in (("reference_claim_ids_agree", True),
                                 ("reference_claim_ids_differ", False)):
                for cid in comparison[group]:
                    ref = claims.get(cid)
                    if (not ref or ref["entity_id"] != eid or ref["field"] != key
                            or (ref["value"] == value) != equal):
                        raise ValueError("stale Items 2 reference comparison")
            resolution = comparison["documentary_resolution"]
            if resolution["exact_current_admission"] or resolution["gameplay_verified"]:
                raise ValueError("unsupported Items 2 evidence promotion")
            fields[key] = {"value": value, "comparison": comparison}
        if entity is not None and entity not in (eid, canonical):
            continue
        if field is not None:
            fields = {k: v for k, v in fields.items() if k == field}
        row = {"entity_id": eid, "name_vi": item["entity_candidate"],
               "historical_strict_catalog_member": in_catalog,
               "source_file_ids": item["source_file_ids"], "fields": fields,
               "canonical_value": None, "current_shop_legal": None}
        if field is None:
            row.update({k: item[k] for k in ("price_gold", "stats", "effect", "recipe", "scope_limit", "build_editor_selection_lock") if k in item})
        impact = intake.get("interaction_impact_qa", {})
        if impact:
            row["interaction_impact"] = {
                "field_routes": [x for x in impact["field_routes"]
                                 if x["entity_id"] == eid and (field is None or x["field"] == field)],
                "conditional_rules": [x for x in impact["conditional_rules"]
                                      if x["entity_id"] == eid] if field is None else [],
                "identity_routes": impact["identity_routes"][eid],
                "current_admission": False,
                "gameplay_verified": False,
            }
        rows.append(row)
    if len(seen) != intake["counts"]["distinct_named_items"]:
        raise ValueError("Items 2 item count mismatch")
    return {"source_receipt": "evidence/owner_client_tooltip_intake_2026-12-11_items2.json",
            "source_kind": "owner_supplied_client_tooltip",
            "capture_date": intake["as_of"], "observed_patch": None,
            "observed_mode": None, "observed_region": intake["region"],
            "project_navigation_patch": "7.3h", "scope_compatibility_required": True,
            "canonical_admission": False, "gameplay_verified": False,
            "runtime_activation_allowed": False, "rows": rows,
            "tear_lineage": intake["owner_lock_clarification"]["tear_family_lineage"]}

def main():
    parser = argparse.ArgumentParser()
    choice = parser.add_mutually_exclusive_group(required=True)
    choice.add_argument("--entity")
    choice.add_argument("--all-catalog", action="store_true",
                        help="Batch exact-scope reference pointers for the receipt catalog")
    choice.add_argument("--single-item-profiles", action="store_true", help="Single-item evidence and remaining-gap projection")
    choice.add_argument("--item-gap-counter", action="store_true", help="Count documentary review cells and named issues")
    parser.add_argument("--summary-only", action="store_true", help="Gap counter totals only")
    parser.add_argument("--owner-items2", action="store_true", help="Separate owner-documentary evidence, not strict or canonical admission")
    parser.add_argument("--patch", required=True)
    parser.add_argument("--field")
    parser.add_argument("--source-root", help="Optional original R2 checkout for pointer-only single-item profiles")
    parser.add_argument("--map", default="summoners_rift")
    parser.add_argument("--mode", default="standard_balance")
    a = parser.parse_args()
    records = load("knowledge/research.json")["records"]
    demand = load("knowledge/consumer_demand.json")
    receipt = current_receipt(demand)
    if a.owner_items2:
        if (not (a.entity or a.all_catalog) or a.patch != "7.3h"
                or a.map != "summoners_rift" or a.mode != "standard_balance"
                or a.source_root or a.summary_only):
            parser.error("--owner-items2 requires entity or catalog navigation at 7.3h standard Rift; source scope remains unknown")
        result = owner_items2_documentary(
            load("evidence/owner_client_tooltip_intake_2026-12-11_items2.json"),
            records, receipt, a.entity, a.field)
        print(json.dumps(result, ensure_ascii=False, sort_keys=True))
        return
    if a.source_root and not (a.single_item_profiles or a.item_gap_counter):
        parser.error("--source-root requires single-item profiles or gap counter")
    if a.summary_only and not a.item_gap_counter:
        parser.error("--summary-only requires --item-gap-counter")
    if a.single_item_profiles or a.item_gap_counter:
        if a.patch != "7.3h" or a.map != "summoners_rift" or a.mode != "standard_balance" or a.field:
            parser.error("single-item profiles require standard Summoner's Rift 7.3h and no field filter")
        review = load("knowledge/item_single_review.json")
        result = single_item_profiles(records, demand, review)
        closure = load("knowledge/item_single_static_closure.json")
        result = apply_single_item_static_closure(result, review, closure)
        if a.item_gap_counter:
            from pathlib import Path
            from tools.item_gap_counter import single_item_gap_counter
            root = a.source_root or Path(__file__).resolve().parents[2] / "laboratory"
            result = single_item_inherited_profiles(result, root)
            result = single_item_gap_counter(result, closure, load("evidence/owner_client_tooltip_intake_2026-12-10.json"))
            if a.summary_only:
                result = result["summary"]
        elif a.source_root:
            result = single_item_inherited_profiles(result, a.source_root)
    elif a.all_catalog:
        if a.map != "summoners_rift" or a.mode != "standard_balance":
            parser.error("standard Summoner's Rift only")
        result = catalog_batch(records, receipt, a.patch, a.field)
    else:
        result = select(records, receipt, a.entity, a.patch, a.field, a.map, a.mode)
    print(json.dumps(result, ensure_ascii=False, sort_keys=True))

if __name__ == "__main__":
    main()
