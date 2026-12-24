"""Regenerate existing derived research reports in one local operation; no source ingestion."""
import argparse
import json
from collections import Counter
from tools.check_research_batch import load,ROOT
from tools.check_knowledge import validate_ledger
from tools.quality_inventory import compute as quality
from tools.field_presence import compute as presence
from tools.research_lookup import check_summary

def derive(ledger,fields,report,summary,audit,field_report,registry):
    validate_ledger(ledger,registry)
    rows=ledger["records"]
    domain_counts=Counter(r["domain"] for r in rows)
    summary=dict(summary,as_of=ledger["as_of"],records=len(rows),reported_changes=len(report["changes"]),
                 domains={d:domain_counts[d] for d in fields["domains"]},
                 patches=dict(sorted(Counter(r["patch"] for r in rows).items())))
    audit=dict(audit,as_of=ledger["as_of"],**quality(ledger,fields,audit["source_hosts"]))
    field_report=dict(field_report,as_of=ledger["as_of"],domains=presence(ledger,fields,field_report["target_patch"]))
    check_summary(summary,ledger,report,fields)
    return summary,audit,field_report

FILES=("knowledge/research_summary.json","knowledge/quality_audit.json","knowledge/field_presence.json")


def inputs():
    """Read each source once per invocation; never cache across runs."""
    registry={s["id"]:s for s in load("sources/registry.json")["sources"]}
    return (load("knowledge/research.json"),load("knowledge/fields.json"),
            load("patches/reported_changes.json"),tuple(load(p) for p in FILES),registry)


def current():
    ledger,fields,report,previous,registry=inputs()
    return derive(ledger,fields,report,*previous,registry)


def run_refresh(write=False):
    ledger,fields,report,previous,registry=inputs()
    results=derive(ledger,fields,report,*previous,registry)
    changed=[p for p,before,value in zip(FILES,previous,results) if before!=value]
    if write:
        for p,value in zip(FILES,results):
            if p in changed:
                (ROOT/p).write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    from tools.component_demand import refresh as refresh_components
    component=refresh_components(write,ledger=ledger["records"],fields=fields)
    from tools.champion_documentary import refresh as refresh_champions
    champions=refresh_champions(write,ledger=ledger)
    return {"changed":changed,"wrote":write,"records":results[0]["records"],"component_projection":component,
            "champion_review":{k:champions[k] for k in ("changed","acceptance")}}


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--write",action="store_true",help="Refresh derived reports only; review diff before commit")
    args=parser.parse_args()
    result=run_refresh(args.write)
    print(json.dumps(result,sort_keys=True))
    if (result["changed"] or result["component_projection"]["changed"] or result["champion_review"]["changed"]) and not args.write:
        raise SystemExit(1)
if __name__=="__main__":
    main()
