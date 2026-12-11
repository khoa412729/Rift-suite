"""C0/C1 reference-only identity and demand projection. No raw copy or engine."""
import re
from collections import defaultdict, Counter
from pathlib import Path
from tools.check_research_batch import load
from tools.r2_local_reader import read_originals
from tools.research_lookup import index_by_entity_field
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
    rule_entities={r["entity_id"] for r in ledger if r["field"]=="effect.rule" and r["value"] is not None}
    queue=[dict(entity_id=i,roles=sorted(demands[i]),scope="reference_rule_missing",consumer="strategist_existing_mechanism_index")
           for i in sorted(demands) if i not in rule_entities]
    return dict(roster=len(champions),nominal_slots=len(identities),role_counts=[sum(r in me["roles"][n] for n in champions) for r in range(5)],
                strategy_capability_rows=sum(mapped.values())+len(unresolved),exact_name=mapped["exact_name"],
                explicit_name_alias=mapped["explicit_name_alias"],unresolved_rows=len(unresolved),distinct_resolved_slots=len(demands),coverage=coverage(ledger),
                unresolved_capability_rows=unresolved,ready_mechanism_rule_queue=queue)

def current(*,ledger=None,record=None,originals=None):
    root=ROOT.parent
    k,_=read_originals(root/"laboratory",load("baseline/r2_manifest.json")) if originals is None else originals
    claims=json.loads((root/"strategy/v1c/research/claims.json").read_text())["claims"]
    rules=json.loads((root/"strategy/v1c/research/interaction_rules.json").read_text())["mechanismEngine"]
    rec=load("knowledge/consumer_demand.json") if record is None else record
    ledger=load("knowledge/research.json")["records"] if ledger is None else ledger
    return k,claims,rules,ledger,rec


def model_projection(k,p,lab,metadata,research,tags,ledger,strategy_queue):
    """Join existing consumer inventories to factual reference IDs. No simulation."""
    def eid(n,s):return "ability:"+slug(n)+"-"+s.lower()
    index=index_by_entity_field(ledger)
    def refs(entity,field):
        return sorted(r["id"] for r in index.get((entity,field),()) if r["value"] is not None)
    slots={eid(c["name"],a["slot"]):a for c in k["champions"] for a in c["abilities"]}
    local=sorted(eid(c["name"],s) for c in lab["roster"]["details"] for s in c["localSlots"] if s not in c["coreSlots"])
    all_lab={eid(c["name"],s) for c in lab["roster"]["details"] for s in set(c["coreSlots"]+c["localSlots"])}
    assert set(local)<=set(slots)
    assets={}
    for kind,domain in (("items","item"),("runes","rune")):
        rows=lab["item_rune_records"][kind]
        assert len({r["name"] for r in rows})==len(rows) and {r["name"] for r in rows}==set(p[kind])
        active=[r for r in rows if r["status"] not in ("not-executed","unclassified")]
        queue=sorted((dict(entity_id=domain+":"+slug(r["name"]),model_status=r["status"]) for r in active
                    if not refs(domain+":"+slug(r["name"]),"effect.rule")),key=lambda x:x["entity_id"])
        assets[kind]=dict(catalog=len(rows),existing_partial_model=len(active),other=len(rows)-len(active),
                          partial_model_with_rule_reference=len(active)-len(queue),partial_model_rule_queue=queue)
    by_id={eid(x["champion"],x["slot"]):x for x in metadata["slots"]}
    assert len(by_id)==len(metadata["slots"])
    outside=sorted(set(by_id)-set(slots))
    mismatch=sorted(i for i in set(by_id)&set(slots) if slug(by_id[i]["name"])!=slug(slots[i]["name"]))
    seeds=[]
    for s in research["seeds"]:
        i=eid(s["champion"],s["slot"])
        assert i in by_id and set(s["tags"])<=set(tags["tags"])
        seeds.append(dict(entity_id=i,identity="outside_pinned_roster" if i not in slots else "name_mismatch" if i in mismatch else "nominal_match",
                          question_count=sum(len(q) for q in s["questions"].values()),families=sorted({tags["tags"][t][0] for t in s["tags"]}),
                          core_rule_refs=refs(i,"effect.rule")))
    seeds.sort(key=lambda x:x["entity_id"])
    queue_ids={r["entity_id"] for r in strategy_queue}
    shared=[s["entity_id"] for s in seeds if s["identity"]=="nominal_match" and not s["core_rule_refs"] and s["entity_id"] in queue_ids]
    local_queue=[i for i in local if not refs(i,"damage.formula")]
    return dict(lab=dict(roster=len(lab["roster"]["details"]),distinct_formula_slots=len(all_lab),local_only_formula_slots=len(local),
                         local_only_formula_refs=len(local)-len(local_queue),local_only_formula_queue=local_queue,assets=assets),
                yi=dict(metadata_slots=len(by_id),nominal_matches=len(by_id)-len(outside)-len(mismatch),outside_pinned_slots=outside,
                        name_mismatches=mismatch,research_seeds=len(seeds),source_question_count=sum(x["question_count"] for x in seeds),
                        seed_rule_refs=sum(bool(x["core_rule_refs"]) for x in seeds),seeds=seeds,shared_strategy_yi_missing_rule=shared))

def current_models(strategy_queue=None,*,ledger=None,record=None,originals=None):
    root=ROOT.parent
    k,p=read_originals(root/"laboratory",load("baseline/r2_manifest.json")) if originals is None else originals
    def read(relative):return json.loads((root/relative).read_text())
    rec=load("knowledge/consumer_demand.json") if record is None else record
    ledger=load("knowledge/research.json")["records"] if ledger is None else ledger
    # The removed Yi snapshot was an exact projection of the same pinned pack.
    # Demand only consumes champion/slot/name; derive those fields from the
    # already verified inputs rather than re-reading or importing a consumer.
    metadata = {"slots": [{"champion": name, "slot": a["slot"], "name": a["name"]}
                          for name, abilities in p["abilities"].items() for a in abilities]}
    return model_projection(k,p,read("laboratory/quality/coverage.json"),metadata,
         read("yi-lab/data/champion_research.json"),read("yi-lab/data/mechanism_map.json"),ledger,
         rec["ready_mechanism_rule_queue"] if strategy_queue is None else strategy_queue)


def scoped_reference_projection(entities,ledger):
    """Use reference IDs by exact scope; do not synthesize a model from mixed patches."""
    by_entity=defaultdict(lambda:defaultdict(list))
    for row in ledger:
        if row["value"] is not None:
            by_entity[row["entity_id"]][(row["patch"],row["region"],row["mode"])].append(row)
    return [dict(entity_id=entity,groups=[dict(scope=list(scope),claim_ids=sorted(r["id"] for r in rows),
                         fields=sorted({r["field"] for r in rows}))
                         for scope,rows in sorted(by_entity[entity].items())])
            for entity in entities]

def live_demand_updates(*,ledger=None,record=None):
    """Refresh derived queues from one invocation-local snapshot; no persistent cache."""
    originals=read_originals(ROOT.parent/"laboratory",load("baseline/r2_manifest.json"))
    k,c,m,l,rec=current(ledger=ledger,record=record,originals=originals)
    actual=project(k,c,m,l,rec["identity_aliases"])
    for key in ("roster","nominal_slots","role_counts","strategy_capability_rows","exact_name",
                "explicit_name_alias","unresolved_rows","distinct_resolved_slots"):
        if actual[key]!=rec["inventory"][key]:
            raise ValueError("identity/roster review required: "+key)
    if actual["unresolved_capability_rows"]!=rec["unresolved_capability_rows"]:
        raise ValueError("capability identity review required")
    queue=actual["ready_mechanism_rule_queue"]
    return dict(inventory=dict(rec["inventory"],after=actual["coverage"]),
                ready_mechanism_rule_queue=queue,model_demand=dict(rec["model_demand"],**current_models(queue,ledger=l,record=rec,originals=originals)))

def main():
    k,c,m,l,rec=current()
    print(json.dumps({"strategy":project(k,c,m,l,rec["identity_aliases"]),"models":current_models()},sort_keys=True))
if __name__=="__main__":
    main()
