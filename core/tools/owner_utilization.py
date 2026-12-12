"""Research-only utilization of the existing owner documentary projection."""
from collections import defaultdict
from math import isfinite
from tools.check_research_batch import load
from tools.owner_documentary import current

def build(projection, receipt, pair_review):
    by_entity = defaultdict(list)
    values = {}
    for row in projection["rows"]:
        if row["preferred_documentary_value"] is not None:
            by_entity[row["entity_id"]].append(row)
            values[row["entity_id"], row["field"]] = row
    formulas = []
    for f in receipt["reconciliation"]["conditional_formula_recipes"]:
        refs = [values[f["entity_id"], k] for k in f["fields"]]
        for i, r in enumerate(refs):
            v = r["preferred_documentary_value"]
            if i == 0 and f["operation"] == "range_affine":
                if not isinstance(v, list) or len(v) != 2 or not all(type(x) in (int, float) for x in v):
                    raise ValueError("numeric endpoints required")
            elif type(v) not in (int, float):
                raise ValueError("non-numeric formula field")
        formulas.append(dict(f, parameters=[{"field": r["field"],
                          "value": r["preferred_documentary_value"],
                          "capture_ids": sorted({x["capture_id"] for x in r["observations"]})}
                         for r in refs], current_admission=False))
    components = {}
    for e in pair_review["component_reference_index"]:
        rows = by_entity[e]
        if rows:
            components[e] = {"fields": [r["field"] for r in rows],
                             "capture_ids": sorted({o["capture_id"] for r in rows for o in r["observations"]})}
    pairs = [{"rune": p["rune"], "spell": p["spell"], "rules": p["rules"],
              "owner_component_fields": [p["rune"], p["spell"]],
              "actual_result": None, "current_admission": False}
             for p in pair_review["pairs"] if p["rune"] in components and p["spell"] in components]
    return {"formula_recipes": formulas, "component_references": components, "pair_references": pairs,
            "runtime_activation_allowed": False, "canonical_admission": False}

def calculate(formula, inputs, monster=False):
    """Illustrative conditional arithmetic; caller supplies eligible values."""
    p = [x["value"] for x in formula["parameters"]]
    if not all(type(x) in (int, float) and isfinite(x) and x >= 0 for x in inputs):
        raise ValueError("nonnegative finite numeric inputs required")
    op = formula["operation"]
    expected = len(p)-1 if op in ("affine", "range_affine") else len(p) if op == "dot" else 0 if op == "sum" else 1
    if len(inputs) != expected:
        raise ValueError("wrong input count")
    if op == "sum":
        return sum(p)
    if op == "dot":
        return sum(x*y for x,y in zip(inputs,p))
    if op == "range_affine":
        delta = sum(x*y for x,y in zip(inputs,p[1:]))
        return [x+delta for x in sorted(p[0])]
    if op == "capped_stacks":
        if inputs[0] != int(inputs[0]):
            raise ValueError("eligible stack count must be integer")
        return p[0]*min(inputs[0],p[1])
    if op == "capped_growth":
        if inputs[0] != int(inputs[0]):
            raise ValueError("eligible completed trigger count must be integer")
        return min(p[1], inputs[0]*p[0])
    if op == "bounded_hit":
        v = max(p[1], inputs[0]*p[0])
        return min(p[2], v) if monster else v
    if op == "linear":
        return inputs[0]*p[0]
    if op == "offset_linear":
        return inputs[0]*p[0]+p[1]
    if op == "affine":
        return p[0]+sum(x*y for x,y in zip(inputs,p[1:]))
    raise ValueError("unknown operation")

def main():
    import argparse, json
    parser = argparse.ArgumentParser()
    parser.add_argument("--summary-only", action="store_true")
    args = parser.parse_args()
    out = build(current(), load("evidence/owner_client_tooltip_intake_2026-12-10.json"),
                load("knowledge/rune_spell_resolution.json"))
    if args.summary_only:
        out = {"formulas": len(out["formula_recipes"]), "components": len(out["component_references"]),
               "pairs_with_both_components": len(out["pair_references"]),
               "canonical_admission": False, "runtime_activation_allowed": False}
    print(json.dumps(out, ensure_ascii=False, sort_keys=True, allow_nan=False))

if __name__ == "__main__":
    main()
