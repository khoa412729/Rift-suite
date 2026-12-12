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

def index_by_entity_field(records):
    """Ephemeral exact identity index; no scope filtering or evidence promotion."""
    from collections import defaultdict
    index=defaultdict(list)
    for row in records:
        index[(row["entity_id"],row["field"])].append(row)
    return index


def lookup_many(records, queries):
    """Batch exact lookups with one ephemeral index, retaining existing semantics.

    Generic ledger navigation only: strict standard-Rift item section review
    remains the responsibility of item_rift_scope, never this index.
    """
    index=index_by_entity_field(records)
    visits=sum(len(rows) for rows in index.values())
    results=[]
    candidate_visits=0
    for query in queries:
        subset=index.get((query["entity"],query["field"]),())
        candidate_visits+=len(subset)
        results.append(lookup(subset,**query))
    return {"results":results,"metrics":{
        "queries":len(results),"ledger_rows_indexed":visits,
        "candidate_rows_examined":candidate_visits,
        "batch_record_visits":visits+candidate_visits,
        "repeated_scan_record_visits":visits*len(results)}}


def domain_batch(records, domains, patch, region, mode):
    """Navigate known entity-field pairs, not the universe of missing fields.

    Items are excluded: use the stricter map/section-reviewed item batch.
    All outputs are references, never admitted facts or completeness claims.
    """
    if not domains or "item" in domains:
        raise ValueError("explicit non-item domains required; use item_rift_scope for items")
    if not all(isinstance(x,str) and x.strip() for x in (patch,region,mode)):
        raise ValueError("explicit patch, region and mode required")
    available={row["domain"] for row in records}
    if not set(domains)<=available:
        raise ValueError("unknown ledger domain")
    pairs=sorted({(row["entity_id"],row["field"]) for row in records
                  if row["domain"] in domains})
    queries=[dict(entity=entity,field=field,patch=patch,region=region,mode=mode)
             for entity,field in pairs]
    batch=lookup_many(records,queries)
    from collections import Counter
    rows=[{"entity_id":q["entity"],"field":q["field"],**result}
          for q,result in zip(queries,batch["results"])]
    return {"kind":"reference_only_known_entity_fields",
            "domains":sorted(set(domains)),"patch":patch,"region":region,"mode":mode,
            "rows":rows,"states":dict(Counter(row["state"] for row in rows)),
            "metrics":batch["metrics"],"coverage_complete":False,
            "runtime_activation_allowed":False}


def check_summary(summary,ledger,report,fields):
    records=ledger["records"]
    expected_domains={d:sum(r["domain"]==d for r in records) for d in fields["domains"]}
    expected_patches={p:sum(r["patch"]==p for r in records) for p in sorted({r["patch"] for r in records})}
    if summary["records"]!=len(records) or summary["reported_changes"]!=len(report["changes"]) or summary["domains"]!=expected_domains or summary["patches"]!=expected_patches or summary["as_of"]!=ledger["as_of"]:
        raise ValueError("research summary drift")
    return {"summary":"PASS","records":len(records),"release":"BLOCKED"}

def main():
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument("--batch-domain",nargs="+",help="Non-item ledger domains; known entity-field navigation")
    parser.add_argument("--owner-documentary", action="store_true", help="Owner-priority documentary projection, separate from exact-scope ledger")
    parser.add_argument("--owner-entity", help="Filter owner documentary projection by exact entity ID")
    parser.add_argument("--owner-summary", action="store_true", help="Owner documentary summary only")
    parser.add_argument("--patch")
    parser.add_argument("--region")
    parser.add_argument("--mode")
    args=parser.parse_args()
    if args.owner_documentary:
        if args.batch_domain or any((args.patch,args.region,args.mode)):
            parser.error("owner documentary context cannot be mixed with exact ledger scope")
        from tools.owner_documentary import current
        result = current()
        if args.owner_entity:
            result["rows"] = [r for r in result["rows"] if r["entity_id"] == args.owner_entity]
        if args.owner_summary:
            result.pop("rows")
    elif args.owner_entity or args.owner_summary:
        parser.error("owner filters require --owner-documentary")
    elif args.batch_domain:
        if not all((args.patch,args.region,args.mode)):
            parser.error("batch requires --patch, --region and --mode")
        result=domain_batch(load("knowledge/research.json")["records"],
                            args.batch_domain,args.patch,args.region,args.mode)
    else:
        if any((args.patch,args.region,args.mode)):
            parser.error("scope flags require --batch-domain")
        result=check_summary(load("knowledge/research_summary.json"),load("knowledge/research.json"),load("patches/reported_changes.json"),load("knowledge/fields.json"))
    print(json.dumps(result,sort_keys=True))

if __name__=="__main__":
    main()
