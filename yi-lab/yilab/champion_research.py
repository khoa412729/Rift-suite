"""M2 research index: metadata and questions, never inferred outcomes."""
import argparse
import json
from collections import Counter
from .__main__ import candidates
from .historical_r2 import load_inventory
from .client_evidence import ROOT,read_json,require

def load():
    catalog, metadata = load_inventory()
    return catalog, metadata, read_json(ROOT/"data/champion_research.json")

def index(catalog,metadata,research):
    for obj in (metadata,research):
        require(obj.get("schema")==1 and obj.get("game")==catalog["game"] and obj.get("patch")==catalog["patch"] and obj.get("mode")=="ranked","scope mismatch")
    require(metadata["source"] in catalog["sources"],"source not pinned")
    expected={(name,a["slot"]):a["name"] for name,abilities in catalog["champions"].items() for a in abilities}
    records={}
    for r in metadata["slots"]:
        key=(r["champion"],r["slot"])
        require(key in expected and key not in records and r["name"]==expected[key],"metadata identity mismatch")
        require(r["metadata_status"] in ("inherited_partial","missing"),"metadata status")
        if r["metadata_status"]=="missing":
            require(not r["fields"] and not r["components"] and r["note"] is None,"missing metadata has content")
        records[key]=r
    require(set(records)==set(expected),"metadata denominator mismatch")
    src={s["id"]:s for s in research["sources"]}
    require(len(src)==len(research["sources"]),"duplicate source")
    curated={}
    for s in research["seeds"]:
        key=(s["champion"],s["slot"])
        require(key in records and key not in curated and bool(s["sources"]) and set(s["sources"])<=set(src),"seed identity or source")
        if "expected_name" in s:
            require(isinstance(s["expected_name"],str) and s["expected_name"].casefold()==records[key]["name"].casefold(),"curated skill identity mismatch")
        for role,questions in s["questions"].items():
            require(role in ("ally","enemy") and bool(questions) and set(questions)<=set("PQWER"),"question scope")
            require(all(isinstance(q,str) and q.endswith("?") or isinstance(q,str) and q.endswith(".") for q in questions.values()),"question text")
        curated[key]=s
    return records,curated

def rows(catalog,metadata,research):
    yield from _rows(catalog, *index(catalog,metadata,research))

def _rows(catalog,records,curated):
    for row in candidates(catalog):
        if row["kind"]!="champion_ability": continue
        key=(row["target"],row["target_slot"])
        r=records[key]; seed=curated.get(key)
        tags=sorted({"component:"+c["kind"] for c in r["components"] if isinstance(c.get("kind"),str)})
        cc=r["fields"].get("cc",{}).get("value")
        if isinstance(cc,dict) and isinstance(cc.get("kind"),str):
            tags.append("cc:"+cc["kind"])
        question=seed["questions"].get(row["role"],{}).get(row["yi_slot"]) if seed else None
        yield {**row,"target_name":r["name"],"metadata_status":r["metadata_status"],
               "metadata_name_match":r["name_match"],"inherited_tags":sorted(set(tags)),
               "research_tags":seed["tags"] if question else [],
               "research_question":question,"research_source_ids":seed["sources"] if question else [],
               "research_status":"queued_source_backed_question" if question else ("metadata_only" if tags else "unclassified"),
               "outcome":None,"client_verified":False}

def summary(catalog,metadata,research):
    records,curated=index(catalog,metadata,research)
    rr=list(_rows(catalog,records,curated))
    return {"patch":catalog["patch"],"champions":len(catalog["champions"]),"slots":len(records),
            "metadata_by_status":dict(Counter(x["metadata_status"] for x in records.values())),
            "slots_with_structured_tags":sum(bool(r["components"] or r["fields"].get("cc")) for r in records.values()),
            "name_mismatches":sum(x["name_match"] is False for x in records.values()),
            "champion_candidates":len(rr),"research_by_status":dict(Counter(x["research_status"] for x in rr)),
            "outcomes_known":0,"client_verified":0}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--champion")
    args=p.parse_args()
    data=load()
    if args.champion:
        require(args.champion in data[0]["champions"],"unknown champion")
        result=[r for r in rows(*data) if r["target"]==args.champion]
    else: result=summary(*data)
    print(json.dumps(result,indent=2,ensure_ascii=False))

if __name__=="__main__": main()
