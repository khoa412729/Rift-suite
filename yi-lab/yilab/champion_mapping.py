"""Map inherited descriptors and curated tags to generic capabilities.

A mapping is not a champion implementation, an applicable pair, or a verified outcome.
"""
import argparse
import json
from collections import Counter,defaultdict
from .champion_research import load,index,rows,_rows
from .client_evidence import ROOT,read_json,require

def load_rules():
    return read_json(ROOT/"data/mechanism_map.json")

def mapping(catalog,metadata,research,rules):
    return _mapping(catalog, *index(catalog,metadata,research), rules)

def _mapping(catalog,records,curated,rules):
    require(rules.get("schema")==1 and rules.get("patch")==catalog["patch"] and rules.get("mode")=="ranked","mapping scope")
    tags=rules["tags"]
    require(isinstance(tags,dict) and bool(tags),"mapping tags")
    for tag,entry in tags.items():
        require(isinstance(tag,str) and isinstance(entry,list) and len(entry)==2 and isinstance(entry[0],str) and entry[1] in ("generic","partial","gap"),"mapping rule")
    result=[]
    for key,r in sorted(records.items()):
        seed=curated.get(key)
        descriptors=[]
        # Do not silently accept mismatched names as matching skill mechanics.
        if r["name_match"] is True:
            descriptors.extend(("component:"+x["kind"],"inherited",x.get("source")) for x in r["components"] if isinstance(x.get("kind"),str))
            cc=r["fields"].get("cc",{})
            if isinstance(cc.get("value"),dict) and isinstance(cc["value"].get("kind"),str):
                descriptors.append(("cc:"+cc["value"]["kind"],"inherited",cc.get("source")))
        if seed:
            descriptors.extend((tag,"curated",sid) for tag in seed["tags"] for sid in seed["sources"])
        grouped=defaultdict(set)
        for tag,origin,source in descriptors:
            grouped[(tag,origin)].add(source or "unspecified_inherited")
        mechanisms=[]
        for (tag,origin),sources in sorted(grouped.items()):
            family,support=tags.get(tag,["unmapped","gap"])
            mechanisms.append({"tag":tag,"origin":origin,"source_ids":sorted(sources),"family":family,"support":support})
        status=("curated_and_inherited" if seed and any(m["origin"]=="inherited" for m in mechanisms) else
                "curated" if seed else "inherited" if mechanisms else
                "missing_metadata" if r["metadata_status"]=="missing" else
                "identity_review" if r["name_match"] is False else "unknown")
        result.append({"champion":key[0],"slot":key[1],"name":r["name"],"status":status,
                       "metadata_name_match":r["name_match"],"mechanisms":mechanisms,
                       "champion_implemented":False,"client_verified":False})
    return result

def report(catalog,metadata,research,rules):
    records,curated=index(catalog,metadata,research)
    slots=_mapping(catalog,records,curated,rules)
    by_champion=defaultdict(list)
    for slot in slots: by_champion[slot["champion"]].append(slot)
    families=defaultdict(set)
    gaps=defaultdict(set)
    for slot in slots:
        key=(slot["champion"],slot["slot"])
        for m in slot["mechanisms"]:
            families[m["family"]].add(key)
            if m["support"]!="generic": gaps[m["family"]].add(key)
    pair_count=question_count=0
    for row in _rows(catalog,records,curated):
        pair_count+=1
        question_count+=bool(row["research_question"])
    return {"champions":len(by_champion),"slots":len(slots),"slots_by_status":dict(Counter(r["status"] for r in slots)),
            "champions_with_descriptors":sum(any(r["mechanisms"] for r in v) for v in by_champion.values()),
            "slots_with_descriptors":sum(bool(r["mechanisms"]) for r in slots),
            "family_slot_counts":{k:len(v) for k,v in sorted(families.items())},
            "gap_or_partial_slot_counts":{k:len(v) for k,v in sorted(gaps.items())},
            "pair_denominator":pair_count,"pair_questions":question_count,
            "champion_implemented":0,"pair_outcomes_known":0,"client_verified":0}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--champion")
    a=p.parse_args()
    data=load(); rules=load_rules()
    if a.champion:
        require(a.champion in data[0]["champions"],"unknown champion")
        result=[r for r in mapping(*data,rules) if r["champion"]==a.champion]
    else: result=report(*data,rules)
    print(json.dumps(result,indent=2,ensure_ascii=False))

if __name__=="__main__": main()
