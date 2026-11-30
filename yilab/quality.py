"""Strict candidate evidence gate. Exit 0 PASS, 2 BLOCKED, 1 invalid/failing evidence."""
import argparse
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
def evaluate(debt,evidence):
    if debt.get("patch")!="7.3g" or evidence.get("patch")!=debt["patch"] or evidence.get("mode")!="ranked":
        raise ValueError("patch/mode mismatch")
    entries=debt["entries"]
    ids=[x["id"] for x in entries]
    if len(ids)!=len(set(ids)) or set(ids)!={*(f"D{i:02}" for i in range(1,13)),*(f"B{i:02}" for i in range(1,5))}:
        raise ValueError("missing or duplicate debt IDs")
    sources=evidence["sources"]
    source_ids={x["id"] for x in sources}
    if len(source_ids)!=len(sources):
        raise ValueError("duplicate sources")
    cases=evidence["cases"]
    if {x["blocker"] for x in cases}!={f"B{i:02}" for i in range(1,5)} or len(cases)!=4:
        raise ValueError("missing client cases")
    if evidence.get("client_verified")!=0:
        raise ValueError("independent client evidence review not implemented; cannot certify")
    for case in cases:
        if case["status"] not in ("documented_partial","unverified") or not set(case["sources"])<=source_ids:
            raise ValueError("invalid evidence case")
    for e in entries:
        if e["type"]=="evidence" and e["status"]!="blocked":
            raise ValueError("evidence blocker cannot close without independent client review")
        if e["status"] not in ("resolved","fix_committed","partial","open","blocked"):
            raise ValueError("invalid debt status")
        if e["status"]=="resolved" and (not e.get("verified_commit") or not e.get("verified_run")):
            raise ValueError("missing software verification reference")
    unresolved=[e["id"] for e in entries if e["status"]!="resolved"]
    return {"decision":"BLOCKED" if unresolved else "PASS","unresolved":unresolved,"client_verified":0}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--allow-blocked",action="store_true")
    args=p.parse_args()
    try:
        result=evaluate(*(json.loads((ROOT/"quality"/name).read_text()) for name in ("debt.json","evidence.json")))
    except (ValueError,KeyError,TypeError,OSError) as exc:
        print(json.dumps({"decision":"FAIL","error":str(exc)})); return 1
    print(json.dumps(result,indent=2))
    return 0 if result["decision"]=="PASS" or args.allow_blocked else 2

if __name__=="__main__":
    raise SystemExit(main())
