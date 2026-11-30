"""Publication chronology and historical change comparisons. No carry-forward."""
import json
from datetime import date
from collections import defaultdict
from tools.check_research_batch import load

def require(ok,msg):
    if not ok:
        raise ValueError(msg)

def check_calendar(calendar,ledger):
    require(calendar["schema"]==1 and calendar["as_of"]==ledger["as_of"],"calendar metadata")
    rows=calendar["versions"]
    require([r["id"] for r in rows]==["7.3","7.3a","7.3b","7.3c","7.3d","7.3e","7.3f","7.3g"],"incomplete 7.3 publication series")
    require(calendar["baseline_pin"]=="7.3g","baseline changed")
    claims={r["id"]:r for r in ledger["records"]}
    for i,r in enumerate(rows):
        require(r["previous_publication"]==(rows[i-1]["id"] if i else None),"invalid publication link")
        require(r["deployment_status"]=="unverified","unsupported deployment claim")
        require(date.fromisoformat(r["publication_date"]).isoformat()==r["publication_date"]<=calendar["as_of"],"invalid date")
        require(not i or rows[i-1]["publication_date"]<r["publication_date"],"publication order")
        c=claims[r["claim_id"]]
        require(c["domain"]=="patch" and c["field"]=="publication_date" and c["patch"]==r["id"] and c["value"]==r["publication_date"] and c["source_locator"]==r["source_locator"] and c["source_id"]=="riot_global","calendar evidence mismatch")
    return {r["id"]:i for i,r in enumerate(rows)}

def compute(calendar,ledger,report):
    positions=check_calendar(calendar,ledger)
    claims={r["id"]:r for r in ledger["records"]}
    groups=defaultdict(list)
    for r in report["changes"]:
        c=claims[r["claim_id"]]
        require(r["patch"] in positions,"change outside calendar")
        groups[(r["entity_id"],r["field"],r["unit"],r["mode"],c["region"])].append(r)
    transitions=[]
    for _,rows in sorted(groups.items(),key=lambda x: min(report["changes"].index(r) for r in x[1])):
        rows=sorted(rows,key=lambda r:positions[r["patch"]])
        for a,b in zip(rows,rows[1:]):
            distance=positions[b["patch"]]-positions[a["patch"]]
            require(distance>0,"multiple changes same field and patch")
            transitions.append({"previous_claim":a["claim_id"],"next_claim":b["claim_id"],"previous_patch":a["patch"],"next_patch":b["patch"],"intervening_publications":distance-1,"state":"reported_values_match" if a["after"]==b["before"] else "reported_values_differ"})
    return {"series_count":len(groups),"transition_count":len(transitions),"mismatch_count":sum(r["state"]=="reported_values_differ" for r in transitions),"nonadjacent_count":sum(r["intervening_publications"]>0 for r in transitions),"transitions":transitions}

def check(calendar,history,ledger,report):
    require(history["schema"]==1 and history["as_of"]==ledger["as_of"],"history metadata")
    result=compute(calendar,ledger,report)
    require(all(history[k]==v for k,v in result.items()),"history inventory drift")
    return {"publication_calendar":"PASS","versions":len(calendar["versions"]),"history":"PASS","series":result["series_count"],"transitions":result["transition_count"],"mismatches":result["mismatch_count"],"nonadjacent":result["nonadjacent_count"],"release":"BLOCKED"}

def timeline(calendar,ledger,report,entity,field,unit,mode,region):
    positions=check_calendar(calendar,ledger)
    claims={r["id"]:r for r in ledger["records"]}
    rows=[r for r in report["changes"] if (r["entity_id"],r["field"],r["unit"],r["mode"],claims[r["claim_id"]]["region"])==(entity,field,unit,mode,region)]
    return {"changes":sorted(rows,key=lambda r:positions[r["patch"]]),"current_value":None,"canonical_value":None,"carry_forward":False}

def main():
    print(json.dumps(check(load("patches/publications.json"),load("patches/history_audit.json"),load("knowledge/research.json"),load("patches/reported_changes.json")),sort_keys=True))
if __name__=="__main__":
    main()
