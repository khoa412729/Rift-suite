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
    summary=dict(summary,as_of=ledger["as_of"],records=len(rows),reported_changes=len(report["changes"]),
                 domains={d:sum(r["domain"]==d for r in rows) for d in fields["domains"]},
                 patches=dict(sorted(Counter(r["patch"] for r in rows).items())))
    audit=dict(audit,as_of=ledger["as_of"],**quality(ledger,fields,audit["source_hosts"]))
    field_report=dict(field_report,as_of=ledger["as_of"],domains=presence(ledger,fields,field_report["target_patch"]))
    check_summary(summary,ledger,report,fields)
    return summary,audit,field_report

def current():
    registry={s["id"]:s for s in load("sources/registry.json")["sources"]}
    return derive(load("knowledge/research.json"),load("knowledge/fields.json"),load("patches/reported_changes.json"),
                  load("knowledge/research_summary.json"),load("knowledge/quality_audit.json"),load("knowledge/field_presence.json"),registry)

FILES=("knowledge/research_summary.json","knowledge/quality_audit.json","knowledge/field_presence.json")
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--write",action="store_true",help="Refresh derived reports only; review diff before commit")
    args=parser.parse_args()
    results=current()
    changed=[p for p,value in zip(FILES,results) if load(p)!=value]
    if args.write:
        for p,value in zip(FILES,results):
            if p in changed:
                (ROOT/p).write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    from tools.component_demand import refresh as refresh_components
    component=refresh_components(args.write)
    print(json.dumps({"changed":changed,"wrote":args.write,"records":results[0]["records"],"component_projection":component},sort_keys=True))
    if (changed or component["changed"]) and not args.write:
        raise SystemExit(1)
if __name__=="__main__":
    main()
