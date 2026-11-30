"""Field vocabulary presence by patch: never call this gameplay coverage."""
import json
from tools.check_research_batch import load

def compute(ledger,fields,target):
    result={}
    for d,definitions in fields["domains"].items():
        all_fields=set(definitions)
        any_fields={r["field"] for r in ledger["records"] if r["domain"]==d and r["value"] is not None}
        current_fields={r["field"] for r in ledger["records"] if r["domain"]==d and r["patch"]==target and r["value"] is not None}
        result[d]={"defined":len(all_fields),"represented_any_patch":len(all_fields&any_fields),"represented_target_patch":len(all_fields&current_fields),"missing_any_patch":sorted(all_fields-any_fields),"missing_target_patch":sorted(all_fields-current_fields)}
    return result
def check(report,ledger,fields):
    if report["schema"]!=1 or report["as_of"]!=ledger["as_of"] or report["target_patch"]!="7.3g":
        raise ValueError("coverage metadata mismatch")
    result=compute(ledger,fields,report["target_patch"])
    if result!=report["domains"]:
        raise ValueError("field presence inventory drift")
    return {"field_presence":"PASS","defined":sum(d["defined"] for d in result.values()),"represented_any_patch":sum(d["represented_any_patch"] for d in result.values()),"represented_target_patch":sum(d["represented_target_patch"] for d in result.values()),"release":"BLOCKED"}
def main():
    print(json.dumps(check(load("knowledge/field_presence.json"),load("knowledge/research.json"),load("knowledge/fields.json")),sort_keys=True))
if __name__=="__main__":
    main()
