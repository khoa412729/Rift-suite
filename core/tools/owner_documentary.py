"""Owner documentary projection: read existing evidence in place; never rewrite the ledger.
Explicit aliases only; no runtime or canonical admission.
"""
import json
from collections import defaultdict, Counter
from tools.check_research_batch import load

def transform(value, operation=None):
    if operation is None or operation == "zero_base_cap":
        return value
    if operation == "minutes":
        return value * 60
    if operation == "times100":
        return round(value * 100, 12)
    if operation in ("first", "second"):
        if not isinstance(value, list) or len(value) != 2:
            raise ValueError("expected pair")
        return value[0 if operation == "first" else 1]
    raise ValueError("unsupported conversion")

def value_shape(value):
    """Preserve types without interpreting an unlabeled numeric icon as a unit."""
    if isinstance(value, bool):
        return "boolean"
    if isinstance(value, (int, float)):
        return "number"
    if isinstance(value, str):
        return "text"
    if isinstance(value, list):
        return "ordered_list"
    if isinstance(value, dict):
        return "object"
    raise ValueError("unsupported owner value shape")

def project(intake, ledger):
    policy = intake["reconciliation"]
    if policy["schema"] != 1 or intake["owner_source_priority"]["canonical_admission"] is not False:
        raise ValueError("owner evidence policy mismatch")
    hist = defaultdict(list)
    for r in ledger:
        hist[(r["entity_id"], r["field"])].append(r)
    groups = defaultdict(list)
    inputs, excluded, seen_images = 0, 0, set()
    def add(entity, scope, raw, value, locator, label, direct=False):
        nonlocal inputs, excluded
        inputs += 1
        specs = policy["field_aliases"].get(entity, {}).get(raw)
        if scope == "arena_excluded":
            excluded += 1
            specs = None
        elif specs is None and entity.startswith("item:"):
            field = policy["item_field_aliases"].get(raw, raw)
            if direct or (entity, field) in hist:
                specs = {"field": field}
        if specs is None:
            specs = [{"field": "owner." + raw}]
        elif isinstance(specs, dict):
            specs = [specs]
        for spec in specs:
            field = spec["field"]
            val = transform(value, spec.get("operation"))
            key = (entity, scope, field)
            groups[key].append({"capture_id": locator, "label": label,
                                "raw_field": raw, "value": val,
                                "operation": spec.get("operation")})
    for folder in intake["folders"]:
        for image in folder["files"]:
            if image["id"] in seen_images:
                raise ValueError("duplicate capture")
            seen_images.add(image["id"])
            sample = image.get("sample")
            if not sample:
                raise ValueError("incomplete extraction")
            for entry in sample.get("entities", [sample]):
                label = entry["entity_candidate"]
                mapping = policy["identity_aliases"][label]
                for raw, value in entry["facts"].items():
                    add(mapping["entity_id"], mapping["scope"], raw, value, image["id"], label)
    for attachment in intake["direct_owner_attachments"]:
        if attachment["canonical_admission"] is not False:
            raise ValueError("attachment admission")
        for raw, value in attachment["facts"].items():
            add(attachment["entity_id"], "standard_build_editor_candidate", raw, value,
                attachment["sha256"], attachment["entity_id"], True)
    rows = []
    for (entity, scope, field), observations in sorted(groups.items()):
        values = []
        for o in observations:
            if o["value"] not in values:
                values.append(o["value"])
        refs = hist.get((entity, field), []) if scope != "arena_excluded" else []
        refinement = next((x for x in policy.get("semantic_refinements", [])
                           if x["entity_id"] == entity and x["field"] == field and
                           all(v in x["allowed_values"] for v in values) and
                           x["preferred"] in values), None)
        if refinement:
            values = [refinement["preferred"]]
        # Historical comparison is documentary only, restricted to standard-balance records.
        comparable = [r for r in refs if r["mode"] == "standard_balance" and
                      r["region"] in ("global", "unspecified", "unknown")]
        mixed_units = len({r["unit"] for r in comparable}) > 1
        if mixed_units:
            comparable = []
        state = ("mode_excluded" if scope == "arena_excluded" else
                 "owner_disputed" if len(values) != 1 else
                 "preferred_documentary_with_history" if comparable else
                 "owner_documentary_only")
        rows.append({"entity_id": entity, "scope": scope, "field": field,
                     "state": state, "preferred_documentary_value": values[0] if state in
                     ("preferred_documentary_with_history", "owner_documentary_only") else None,
                     "observations": observations,
                     "semantic_refinement": refinement,
                     "value_shape": value_shape(observations[0]["value"]),
                     "matching_historical_claim_ids": sorted(r["id"] for r in comparable if r["value"] in values),
                     "different_historical_claim_ids": sorted(r["id"] for r in comparable if r["value"] not in values),
                     "other_scope_claim_ids": sorted(r["id"] for r in refs if r not in comparable),
                     "historical_unit_ambiguity": mixed_units,
                     "canonical_value": None})
    # Hold only the explicitly disputed source clauses, across all repeated scrolls.
    # Distinct cannon/vehicle identities are not a numeric conflict.
    for row in rows:
        held = policy["conflict_holds"].get(row["entity_id"], [])
        if any(o["raw_field"] in held for o in row["observations"]):
            row["source_conflict_review_required"] = True
            row["preferred_documentary_value"] = None
            row["state"] = "source_conflict_review_required"
    return {"kind": "owner_documentary_projection", "owner_confirmed_as_of": policy["owner_priority_as_of"],
            "summary": {"drive_images": len(seen_images), "direct_attachments": len(intake["direct_owner_attachments"]),
                        "input_field_observations": inputs, "excluded_field_observations": excluded,
                        "unique_entity_scope_fields": len(rows),
                        "entities": len({r["entity_id"] for r in rows}),
                        "states": dict(Counter(r["state"] for r in rows)),
                        "historical_links": sum(len(r["matching_historical_claim_ids"]) + len(r["different_historical_claim_ids"]) for r in rows),
                        "matching_historical_links": sum(len(r["matching_historical_claim_ids"]) for r in rows),
                        "different_historical_links": sum(len(r["different_historical_claim_ids"]) for r in rows)},
            "rows": rows, "source_conflicts": intake["map_folder_review"]["conflicts"],
            "runtime_activation_allowed": False, "canonical_admission": False}

def current():
    return project(load("evidence/owner_client_tooltip_intake_2026-12-10.json"),
                   load("knowledge/research.json")["records"])

def main():
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--entity")
    parser.add_argument("--summary-only", action="store_true")
    args = parser.parse_args()
    result = current()
    if args.entity:
        result["rows"] = [r for r in result["rows"] if r["entity_id"] == args.entity]
    if args.summary_only:
        result.pop("rows")
    print(json.dumps(result, ensure_ascii=False, sort_keys=True, allow_nan=False))

if __name__ == "__main__":
    main()
