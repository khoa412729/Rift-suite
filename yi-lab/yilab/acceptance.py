"""Report initial condition coverage from diagnostic comparisons, never certify."""
import argparse
import json
from .client_evidence import ROOT,read_json,require
from .calibration import METRIC_UNITS,compare

def matrix_report(matrix,protocol,plans,diagnostics):
    require(matrix.get("schema")==1,"matrix schema")
    for k in ("game","patch","mode"):
        require(matrix.get(k)==protocol[k],"matrix scope")
    cases=matrix["cases"]
    require(isinstance(cases,list) and bool(cases),"matrix cases")
    ids=[c["id"] for c in cases]
    require(len(ids)==len(set(ids)),"duplicate case")
    require({c["measurement"] for c in cases}=={m["id"] for m in protocol["measurements"]},"measurement group coverage")
    plan_by_id={p["id"]:p for p in plans["comparisons"]}
    rows=[]
    for case in cases:
        require(case["metric"] in METRIC_UNITS.get(case["measurement"],{}),"unsupported matrix metric")
        require(isinstance(case["conditions"],dict) and bool(case["conditions"]),"matrix conditions")
        matches=[]
        for result in diagnostics["comparisons"]:
            p=plan_by_id[result["id"]]
            if p["measurement"]==case["measurement"] and p["metric"]==case["metric"] and all(k in p["conditions"] and p["conditions"][k]==v for k,v in case["conditions"].items()):
                matches.append(result["status"])
        state="not_compared" if not matches else ("mismatch" if "mismatch" in matches else "diagnostic_match")
        rows.append({"id":case["id"],"status":state})
    return {"status":"initial_checklist_only","total":len(rows),"not_compared":sum(r["status"]=="not_compared" for r in rows),
            "diagnostic_match":sum(r["status"]=="diagnostic_match" for r in rows),"mismatch":sum(r["status"]=="mismatch" for r in rows),
            "cases":rows,"client_verified":0,"release_certified":False}

def main():
    p=argparse.ArgumentParser()
    p.parse_args()
    try:
        q=ROOT/"quality"
        protocol=read_json(q/"client_protocol.json")
        plans=read_json(q/"calibration_plans.json")
        diagnostics=compare(read_json(q/"client_observations.json"),protocol,read_json(q/"client_reviews.json"),q,plans)
        print(json.dumps(matrix_report(read_json(q/"acceptance_matrix.json"),protocol,plans,diagnostics),indent=2))
        return 0
    except (ValueError,TypeError,KeyError,OSError,OverflowError) as exc:
        print(json.dumps({"status":"invalid","error":str(exc)}));return 1

if __name__=="__main__":
    raise SystemExit(main())
