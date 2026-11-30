"""Check selected reported patch changes and source-comparison audit references."""
import json
from pathlib import Path
from tools.field_types import validate_field
from tools.check_knowledge import compare, validate_ledger
ROOT=Path(__file__).resolve().parents[1]

def require(ok,msg):
    if not ok:
        raise ValueError(msg)

def check(report,audit,ledger,registry):
    groups=validate_ledger(ledger,registry)
    claims={r["id"]:r for r in ledger["records"]}
    require(report["schema"]==audit["schema"]==1,"schema mismatch")
    require(report["as_of"]==audit["as_of"]==ledger["as_of"],"date mismatch")
    seen=set()
    for row in report["changes"]:
        require(row["id"] not in seen,"duplicate change")
        seen.add(row["id"])
        r=claims[row["claim_id"]]
        require(r["source_id"]=="riot_global" and r["evidence_kind"]=="publisher_announcement","not publisher evidence")
        require(all(r[k]==row[k] for k in ("entity_id","field","unit","patch","mode","source_locator")),"scope mismatch")
        require(r["value"]==row["after"] and row["before"]!=row["after"],"value mismatch")
        validate_field(dict(r,value=row["before"]))
        require(bool(row["before_basis"].strip()),"missing prior limitation")
    ids=set()
    for o in audit["observations"]:
        require(o["id"] not in ids,"duplicate observation")
        ids.add(o["id"])
        require(len(set(o["claim_ids"]))==len(o["claim_ids"])>=2,"comparison references")
        rows=[claims[i] for i in o["claim_ids"]]
        g=compare(rows)
        if o["kind"]=="mirror":
            require(len(g)==1 and g[0]["known_upstream_families"]==1 and g[0]["state"]=="consistent_unverified","mirror classification")
        elif o["kind"]=="same_scope_conflict":
            require(len(g)==1 and g[0]["state"]=="disputed" and g[0]["canonical_value"] is None,"conflict not preserved")
        elif o["kind"]=="scope_mismatch":
            require(len(g)>1,"scope not actually different")
        else:
            raise ValueError("unknown comparison classification")
        require(bool(o["decision"].strip()),"missing decision")
    return {"research_records":len(claims),"scope_groups":len(groups),"reported_changes":len(seen),"comparison_audits":len(ids),"release":"BLOCKED"}

def load(p):
    return json.loads((ROOT/p).read_text(encoding="utf-8"))

def main():
    registry={s["id"]:s for s in load("sources/registry.json")["sources"]}
    print(json.dumps(check(load("patches/reported_changes.json"),load("knowledge/comparison_audit.json"),load("knowledge/research.json"),registry),sort_keys=True))

if __name__=="__main__":
    main()
