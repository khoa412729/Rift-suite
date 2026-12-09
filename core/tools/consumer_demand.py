"""C0/C1 reference-only identity and demand projection. No raw copy or engine."""
import re
from collections import defaultdict, Counter
from pathlib import Path
from tools.check_research_batch import load
from tools.r2_local_reader import read_originals
from tools.research_lookup import lookup
import json

ROOT=Path(__file__).resolve().parents[1]
def slug(value):
    return re.sub(r"[^a-z0-9]+","-",value.lower()).strip("-")

def project(k,claims,me,ledger,aliases):
    identities={}
    champions={}
    for c in k["champions"]:
        assert c["name"] not in champions
        champions[c["name"]]=c
        assert {a["slot"] for a in c["abilities"]}==set("PQWER") and len(c["abilities"])==5
        for a in c["abilities"]:
            entity="ability:"+slug(c["name"])+"-"+a["slot"].lower()
            assert entity not in identities
            identities[entity]=a
    assert set(champions)==set(me["roles"])
    by_claim={c["id"]:c for c in claims}
    assert len(by_claim)==len(claims)
    demands=defaultdict(set);unresolved=[];mapped=Counter()
    for role,rs in me["capabilities"].items():
        for row in rs:
            n=by_claim[row["claim"]]["champion"]
            abilities=champions[n]["abilities"]
            hits=[a for a in abilities if slug(a["name"])==slug(row["ability"])]
            how="exact_name"
            alias=aliases.get(n+"|"+row["ability"])
            if not hits and alias:
                hits=[a for a in abilities if a["slot"]==alias]
                how="explicit_name_alias"
            if len(hits)!=1:
                unresolved.append(dict(champion=n,ability=row["ability"],claim=row["claim"],role=role))
                continue
            mapped[how]+=1
            entity="ability:"+slug(n)+"-"+hits[0]["slot"].lower()
            demands[entity].add(role)
    subids={"ability:hwei-"+x+y for x in "qwe" for y in "qwe"}
    def coverage(records):
        a=[r for r in records if r["domain"]=="ability"]
        return dict(nominal_slots_with_any_reference=len({r["entity_id"] for r in a if r["entity_id"] in identities}),
                    nominal_slots_with_effect_rule=len({r["entity_id"] for r in a if r["entity_id"] in identities and r["field"]=="effect.rule" and r["value"] is not None}),
                    nominal_slots_exact_ranked_global=len({r["entity_id"] for r in a if r["entity_id"] in identities and (r["patch"],r["region"],r["mode"])==("7.3g","global","ranked") and r["value"] is not None}),
                    distinct_subability_ids=sorted({r["entity_id"] for r in a if r["entity_id"] in subids}),
                    unresolved_ability_ids=sorted({r["entity_id"] for r in a if r["entity_id"] not in identities and r["entity_id"] not in subids}))
    queue=[dict(entity_id=i,roles=sorted(demands[i]),scope="reference_rule_missing",consumer="strategist_existing_mechanism_index")
           for i in sorted(demands) if not any(r["entity_id"]==i and r["field"]=="effect.rule" and r["value"] is not None for r in ledger)]
    return dict(roster=len(champions),nominal_slots=len(identities),role_counts=[sum(r in me["roles"][n] for n in champions) for r in range(5)],
                strategy_capability_rows=sum(mapped.values())+len(unresolved),exact_name=mapped["exact_name"],
                explicit_name_alias=mapped["explicit_name_alias"],unresolved_rows=len(unresolved),distinct_resolved_slots=len(demands),coverage=coverage(ledger),
                unresolved_capability_rows=unresolved,ready_mechanism_rule_queue=queue)

def current():
    root=ROOT.parent
    k,_=read_originals(root/"laboratory",load("baseline/r2_manifest.json"))
    claims=json.loads((root/"strategy/v1c/research/claims.json").read_text())["claims"]
    rules=json.loads((root/"strategy/v1c/research/interaction_rules.json").read_text())["mechanismEngine"]
    rec=load("knowledge/consumer_demand.json")
    ledger=load("knowledge/research.json")["records"]
    return k,claims,rules,ledger,rec

def main():
    k,c,m,l,rec=current()
    print(json.dumps(project(k,c,m,l,rec["identity_aliases"]),sort_keys=True))
if __name__=="__main__":
    main()
