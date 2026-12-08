"""Compare reviewed measurement groups to reproducible scenario predictions.

Diagnostic comparisons do not verify a client, determine tolerances, or certify release.
"""
import argparse
import json
import math
import re
from pathlib import Path
from .client_evidence import ROOT, read_json, require
from .client_review import review_report
from .scenario import run_scenario
from .trace_metrics import TRACE_METRICS, extract
from .stats import inherited_stat

# Only comparable summary measurements are accepted. A scenario's final clock
# is caller supplied and is not an independent attack-timing prediction.
MEASUREMENT_METRICS={
    "B03.w_guard":{"incoming_hp_damage"},
    "B03.w_heal":{"healing"},
    "B03.w_turret_true":{"incoming_hp_damage"},
    "B04.effects":{"damage","shield_damage","incoming_hp_damage","healing"},
}
STAT_METRICS={f"stat_{name}":"stat" for name in ("hp","ad","armor","mr","mana","hpRegen","manaRegen","ms")}
METRIC_UNITS={group:{metric:"hp" for metric in metrics} for group,metrics in MEASUREMENT_METRICS.items()}
for group,metrics in TRACE_METRICS.items():
    METRIC_UNITS.setdefault(group,{}).update(metrics)
METRIC_UNITS["B01.stats"]=STAT_METRICS
def compare(bundle,protocol,reviews,attachments,plans):
    report=review_report(bundle,protocol,reviews,attachments)
    require(isinstance(plans,dict) and plans.get("schema")==1,"comparison schema")
    for key in ("game","patch","mode"):
        require(plans.get(key)==protocol[key],"comparison scope mismatch")
    require(isinstance(plans.get("comparisons"),list),"comparisons")
    rows={r["id"]:r for r in bundle["observations"]}
    groups={tuple(g["observations"]):g for g in report["reviewed_groups"]}
    seen=set()
    results=[]
    for p in plans["comparisons"]:
        require(isinstance(p,dict),"comparison")
        ident=p.get("id")
        require(isinstance(ident,str) and bool(ident.strip()) and ident not in seen,"comparison ID")
        seen.add(ident)
        ids=p.get("observations")
        require(isinstance(ids,list) and all(isinstance(x,str) for x in ids),"observation IDs")
        key=tuple(sorted(ids))
        require(key in groups,"comparison requires complete reviewed group")
        group=groups[key]
        require(p.get("measurement")==group["measurement"] and p.get("conditions")==group["conditions"] and p.get("client_build")==group["client_build"],"group binding mismatch")
        require(isinstance(p.get("engine_commit"),str) and re.fullmatch(r"[0-9a-f]{40}",p["engine_commit"]),"engine commit required")
        metric=p.get("metric")
        allowed=METRIC_UNITS.get(group["measurement"],{})
        require(isinstance(metric,str) and metric in allowed,"unsupported metric for measurement")
        unit=allowed[metric]
        require(all(rows[i]["unit"]==unit for i in ids),"unit mismatch")
        tolerance=p.get("absolute_tolerance")
        require(type(tolerance) in (int,float) and math.isfinite(tolerance) and tolerance>=0,"invalid tolerance")
        if unit=="sequence":
            require(tolerance==0,"sequence comparison requires exact equality")
        require(isinstance(p.get("tolerance_reason"),str) and bool(p["tolerance_reason"].strip()),"tolerance rationale required")
        scenario=run_scenario(p["scenario"])
        require(p.get("input_sha256")==scenario["input_sha256"] and p.get("result_sha256")==scenario["result_sha256"],"scenario hash mismatch")
        index=p.get("event_index",0)
        require(type(index) is int and index>=0,"invalid event index")
        if metric in STAT_METRICS:
            require(index==0,"stat comparison does not use event index")
            predicted=inherited_stat(metric,group["conditions"])
            origin="inherited_baseline"
        elif metric in TRACE_METRICS.get(group["measurement"],{}):
            predicted=extract(scenario["result"],metric,index)
            origin="modeled_trace"
        else:
            require(index==0,"summary comparison does not use event index")
            predicted=scenario["result"]["summary"][metric]
            origin="modeled_summary"
        if unit=="sequence":
            require(isinstance(predicted,list) and bool(predicted),"unavailable sequence")
        else:
            require(type(predicted) in (int,float) and math.isfinite(predicted),"unavailable prediction")
        samples=[]
        for i in key:
            actual=rows[i]["value"]
            if unit=="sequence":
                samples.append({"observation":i,"observed":actual,"absolute_error":None,"within_tolerance":predicted==actual})
            else:
                error=abs(predicted-actual)
                require(math.isfinite(error),"nonfinite comparison")
                samples.append({"observation":i,"observed":actual,"absolute_error":error,"within_tolerance":error<=tolerance})
        results.append({"id":ident,"measurement":group["measurement"],"metric":metric,"predicted":predicted,"prediction_origin":origin,"event_index":index,
                        "engine_commit_declared":p["engine_commit"],"input_sha256":scenario["input_sha256"],
                        "result_sha256":scenario["result_sha256"],"samples":samples,
                        "status":"within_tolerance" if all(s["within_tolerance"] for s in samples) else "mismatch"})
    return {"status":"diagnostic_only","comparisons":results,"client_verified":0,"release_certified":False}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("plans",type=Path)
    p.add_argument("--attachments",type=Path,default=ROOT/"quality")
    a=p.parse_args()
    try:
        result=compare(read_json(ROOT/"quality/client_observations.json"),read_json(ROOT/"quality/client_protocol.json"),
                       read_json(ROOT/"quality/client_reviews.json"),a.attachments,read_json(a.plans))
        print(json.dumps(result,indent=2,allow_nan=False))
        return 0
    except (ValueError,TypeError,KeyError,OSError,OverflowError) as exc:
        print(json.dumps({"status":"invalid","error":str(exc)})); return 1

if __name__=="__main__":
    raise SystemExit(main())
