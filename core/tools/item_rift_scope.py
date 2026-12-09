"""Strict development-only Wild Rift standard 5v5 item reference projection.

The underlying historical ledger is preserved. No fallback to unreviewed
claims, other patches, maps, modes, or consumer runtime.
"""
import argparse
import json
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
