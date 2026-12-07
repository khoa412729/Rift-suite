"""Exact-scope lookup. Historical candidates remain explicitly noncanonical."""
import json
from tools.check_research_batch import load
from tools.check_knowledge import compare

def lookup(records, entity, field, patch, region, mode):
    candidates=[r for r in records if r["entity_id"]==entity and r["field"]==field]
    exact=[r for r in candidates if all(r[k]==v for k,v in (("patch",patch),("region",region),("mode",mode)))]
    other=[r for r in candidates if r not in exact]
    groups=compare(exact)
    state="no_exact_scope" if not exact else "disputed_reference" if any(g["state"]=="disputed" for g in groups) else "multiple_reference_scopes" if len(groups)>1 else "reference_only"
    return {"state":state, "exact":groups,
            "historical_or_other_scope_ids":sorted(r["id"] for r in other), "canonical_value":None}

def check_summary(summary,ledger,report,fields):
    records=ledger["records"]
    expected_domains={d:sum(r["domain"]==d for r in records) for d in fields["domains"]}
    expected_patches={p:sum(r["patch"]==p for r in records) for p in sorted({r["patch"] for r in records})}
    if summary["records"]!=len(records) or summary["reported_changes"]!=len(report["changes"]) or summary["domains"]!=expected_domains or summary["patches"]!=expected_patches or summary["as_of"]!=ledger["as_of"]:
        raise ValueError("research summary drift")
    return {"summary":"PASS","records":len(records),"release":"BLOCKED"}

def main():
    print(json.dumps(check_summary(load("knowledge/research_summary.json"),load("knowledge/research.json"),load("patches/reported_changes.json"),load("knowledge/fields.json")),sort_keys=True))

if __name__=="__main__":
    main()
