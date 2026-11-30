"""Generic executable scenario pack. Results are not named champion outcomes."""
import argparse
import json
import math
from collections import Counter
from .champion_research import load
from .champion_mapping import mapping,load_rules
from .scenario import run_scenario
from .client_evidence import ROOT,read_json,require

def run_pack(pack):
    require(pack.get("schema")==1 and pack.get("patch")=="7.3g" and pack.get("mode")=="ranked","fixture scope")
    cases=pack["cases"]
    require(isinstance(cases,list) and bool(cases),"fixture cases")
    ids=set()
    result=[]
    for case in cases:
        ident=case["id"]
        require(isinstance(ident,str) and ident and ident not in ids,"fixture identity")
        ids.add(ident)
        require(isinstance(case["family"],str) and case["family"],"fixture family")
        spec={**pack["base"],"actions":case["actions"]}
        output=run_scenario(spec)
        summary=output["result"]["summary"]
        expected=case["expected"]
        require(isinstance(expected,dict) and bool(expected) and set(expected)<=set(summary),"fixture metrics")
        for key,value in expected.items():
            actual=summary[key]
            require(type(value) in (int,float) and math.isfinite(value) and type(actual) in (int,float) and math.isclose(actual,value,rel_tol=1e-9,abs_tol=1e-9),ident+" metric "+key+" mismatch")
        result.append({"id":ident,"family":case["family"],"status":"synthetic_pass","result_sha256":output["result_sha256"]})
    return result

def report(pack,slots):
    cases=run_pack(pack)
    families={c["family"] for c in cases}
    associations=[]
    for slot in slots:
        matched=sorted({m["family"] for m in slot["mechanisms"] if m["family"] in families and m["support"]=="generic"})
        if matched:
            associations.append({"champion":slot["champion"],"slot":slot["slot"],"generic_families":matched})
    return {"status":"generic_fixtures_only","fixtures_passed":len(cases),"families_exercised":sorted(families),
            "slots_with_generic_fixture_reference":len(associations),"associations":associations,"fixtures":cases,
            "champion_scenarios_executed":0,"pair_outcomes_known":0,"client_verified":0}

def main():
    p=argparse.ArgumentParser()
    p.parse_args()
    data=load()
    print(json.dumps(report(read_json(ROOT/"data/mechanism_fixtures.json"),mapping(*data,load_rules())),indent=2,ensure_ascii=False))
if __name__=="__main__": main()
