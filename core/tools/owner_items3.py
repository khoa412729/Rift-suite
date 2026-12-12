"""Read the reconciled owner Items 3 receipt in place; no canonical selector mutation."""
import argparse
import json
import math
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

def main():
    p = argparse.ArgumentParser(description=__doc__)
    choice = p.add_mutually_exclusive_group(required=True)
    choice.add_argument("--entity")
    choice.add_argument("--summary-only", action="store_true")
    p.add_argument("--field")
    p.add_argument("--patch", required=True)
    a = p.parse_args()
    if a.patch != "7.3h" or (a.summary_only and a.field):
        p.error("documentary navigation at 7.3h only; observed scope remains unknown")
    out = owner_items3_documentary(load(SOURCE), load("knowledge/research.json")["records"],
                                   current_receipt(load("knowledge/consumer_demand.json")))
    rows = out.pop("rows")
    if a.entity:
        row = item_row({"rows": rows}, a.entity, a.field)
        if row is None:
            p.error("identity not in Items 3")
        out["row"] = row
    print(json.dumps(out, ensure_ascii=False, sort_keys=True))
if __name__ == "__main__":
    main()
