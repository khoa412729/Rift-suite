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


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--entity", required=True)
    parser.add_argument("--patch", required=True)
    parser.add_argument("--field")
    parser.add_argument("--map", default="summoners_rift")
    parser.add_argument("--mode", default="standard_balance")
    a = parser.parse_args()
    print(json.dumps(select(load("knowledge/research.json")["records"], current_receipt(load("knowledge/consumer_demand.json")), a.entity, a.patch, a.field, a.map, a.mode), ensure_ascii=False, sort_keys=True))

if __name__ == "__main__":
    main()
