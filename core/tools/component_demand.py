"""Read-only classification of Laboratory local model declarations.
No JS execution, no model duplication, no source value export or evidence promotion.
"""
import re
import json
import hashlib
from collections import Counter, defaultdict
from tools.consumer_demand import ROOT, slug
from tools.check_research_batch import load

BASE_FIELDS={"damage":["damage.base_by_rank","damage.initial_base_by_rank","damage.secondary_base_by_rank","damage.passive_base_by_rank","damage.active_base_by_rank"],"shield":["shield.base_by_rank","shield.initial_base_by_rank","shield.maximum_base_by_rank"],"healing":["healing.base_by_rank"]}
TERM_FIELDS={"damage":{"ad":["damage.attack_damage_ratio","damage.ad_ratio_by_rank"],"bonusAd":["damage.bonus_ad_ratio","damage.bonus_ad_ratio_by_rank"],"ap":["damage.ap_ratio","damage.ap_ratio_by_rank"],"targetMaxHp":["damage.target_max_health_ratio","damage.target_max_health_by_rank"],"targetCurrentHp":["damage.target_current_health_ratio"],"maxHp":[]},"shield":{"ap":["shield.ap_ratio","shield.initial_ap_ratio","shield.maximum_ap_ratio"],"maxHp":["shield.max_health_ratio"],"ad":[],"bonusAd":[],"targetMaxHp":[],"targetCurrentHp":[]},"healing":{"ad":["healing.attack_damage_ratio","healing.attack_damage_by_rank"],"bonusAd":[],"ap":["healing.ap_ratio"],"maxHp":[],"targetMaxHp":[],"targetCurrentHp":[]}}
QUESTIONS={"brand-q":["crowd_control","passive_interaction"],"brand-w":["passive_interaction"],"brand-e":["target_selection","passive_interaction"],"brand-r":["bounce","passive_interaction"],"corki-r":["ammo","recharge","variant","resource"],"darius-q":["variant","healing","bleed"],"darius-w":["empowered_attack","crowd_control"],"darius-r":["stack_scaling","reset"],"diana-q":["mark"],"diana-w":["shield","hit_sequence"],"diana-e":["mobility","mark","reset"],"gragas-q":["charge","crowd_control"],"gragas-w":["empowered_attack","damage_reduction"],"gragas-e":["mobility","crowd_control","cooldown_refund"],"gragas-r":["crowd_control"],"graves-q":["hit_sequence","terrain"],"graves-w":["crowd_control","vision"],"graves-r":["variant","mobility"],"jarvan-iv-p":["per_target_cooldown"],"jarvan-iv-q":["resistance_shred","mobility","crowd_control"],"jarvan-iv-w":["shield","crowd_control"],"jarvan-iv-e":["buff","mobility","crowd_control"],"jarvan-iv-r":["mobility","terrain"],"jax-q":["mobility","target_selection"],"jax-w":["empowered_attack"],"jax-e":["attack_prevention","damage_reduction","crowd_control"],"jax-r":["passive_interaction","buff","damage_reduction"],"jhin-q":["bounce"],"jhin-w":["crowd_control","mark"],"jhin-r":["hit_sequence","missing_health_scaling","crit"],"kog-maw-q":["resistance_shred"],"kog-maw-w":["empowered_attack","range","duration"],"kog-maw-e":["crowd_control"],"kog-maw-r":["missing_health_scaling","resource","variant"],"lucian-p":["empowered_attack","cooldown_refund"],"lucian-q":["target_selection"],"lucian-w":["mark","buff"],"morgana-q":["crowd_control"],"morgana-w":["tick_sequence","missing_health_scaling"],"morgana-e":["shield","cc_immunity"],"morgana-r":["hit_sequence","crowd_control"],"nasus-q":["empowered_attack","stack_scaling","reset"],"orianna-q":["target_selection","position"],"orianna-w":["crowd_control","buff","position"],"orianna-e":["shield","buff","position"],"orianna-r":["crowd_control","position"],"pantheon-q":["variant","charge","crit"],"pantheon-w":["mobility","crowd_control","passive_interaction"],"pantheon-e":["damage_reduction","hit_sequence"],"pantheon-r":["mobility","variant"],"senna-q":["healing","on_hit"],"senna-w":["crowd_control"],"senna-r":["shield","target_selection"],"tristana-w":["mobility","reset","stack_scaling"],"tristana-e":["stack_scaling","duration","crit"],"tristana-r":["crowd_control","stack_scaling"],"twitch-e":["stack_scaling","target_selection"],"veigar-q":["stack_scaling","target_selection"],"veigar-w":["stack_scaling","timing"],"veigar-r":["missing_health_scaling"],"vi-q":["charge","mobility","crowd_control"],"vi-e":["empowered_attack","charges"],"zeri-e":["mobility","empowered_attack","crit","charges"],"zeri-q":["charge","variant"],"zeri-r":["buff","hit_sequence"],"zeri-w":["terrain","variant","crowd_control"]}

def blob_sha(raw):
    return hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()

def model_declarations(source):
    # R4 is a JS object rather than JSON. Read only the declaration metadata;
    # the current literal has slot, kind and one coefficient, no evaluation.
    match=re.search(r"const R4_CORKI_EFFECT=(\{[^\n]*\});",source)
    if not match:
        raise ValueError("missing R4 declaration")
    obj=match.group(1)
    if not re.search(r"slot:'R'.*kind:'physical'.*base:\[70,140,210\].*terms:\{bonusAd:\.65\}",obj):
        raise ValueError("R4 declaration changed; review required")
    yield (4,"Corki",0,"R","physical",["bonusAd"])
    for n in range(5,10):
        matches=re.findall(r"const LAB_R"+str(n)+r"=(\{[^\n]*\});",source)
        if len(matches)!=1:
            raise ValueError("missing or duplicate model table R"+str(n))
        data=json.loads(matches[0])
        for champion,rows in data["effects"].items():
            for i,row in enumerate(rows):
                if not isinstance(row.get("base"),list) or not isinstance(row.get("terms"),dict):
                    raise ValueError("unexpected component shape")
                yield (n,champion,i,row["slot"],row["kind"],sorted(row["terms"]))

def classify(source,coverage,ledger,fields):
    ids=sorted("ability:"+slug(c["name"])+"-"+s.lower() for c in coverage["roster"]["details"]
               for s in c["localSlots"] if s not in c["coreSlots"])
    if len(ids)!=len(set(ids)):
        raise ValueError("duplicate local slot")
    if set(QUESTIONS)!={e.removeprefix("ability:") for e in ids}:
        raise ValueError("mechanism question inventory drift")
    by_entity=defaultdict(list)
    for row in ledger:
        if row["value"] is not None:
            by_entity[row["entity_id"]].append(row)
    def candidates(entity,fs):
        if not set(fs)<=set(fields):
            raise ValueError("unknown candidate field")
        return sorted(x["id"] for x in by_entity[entity] if x["field"] in fs)
    def reference_info(entity,fs):
        ids=candidates(entity,fs)
        groups=defaultdict(list)
        for row in by_entity[entity]:
            if row["id"] in ids:
                groups[(row["patch"],row["region"],row["mode"])].append(row["id"])
        state=("schema_mapping_review" if not fs else "no_reference" if not ids else
               "exact_ranked_reference_candidate" if ("7.3g","global","ranked") in groups else
               "target_standard_balance_candidate" if ("7.3g","global","standard_balance") in groups else "other_scope_only")
        return dict(candidate_claim_ids=ids,reference_scopes=[dict(scope=list(scope),claim_ids=sorted(v)) for scope,v in sorted(groups.items())],state=state)
    components=[]
    for n,ch,i,slot,kind,terms in model_declarations(source):
        entity="ability:"+slug(ch)+"-"+slot.lower()
        if entity not in ids:
            continue
        family="damage" if kind in ("physical","magic","true") else "shield" if kind=="shield" else "healing" if kind=="heal" else None
        if family is None:
            raise ValueError("unclassified model kind")
        params=[("base",BASE_FIELDS[family])]
        for term in terms:
            if term not in TERM_FIELDS[family]:
                raise ValueError("unmapped model variable "+term)
            params.append((term,TERM_FIELDS[family][term]))
        components.append(dict(entity_id=entity,locator=dict(round=n,champion=ch,index=i,slot=slot),
            kind=kind,family=family,parameters=[dict(parameter=param,candidate_fields=fs,
            **reference_info(entity,fs))
            for param,fs in params],admitted=False))
    components.sort(key=lambda x:(x["entity_id"],x["locator"]["round"],x["locator"]["index"]))
    locators={(x["locator"]["round"],x["locator"]["champion"],x["locator"]["index"]) for x in components}
    if len(locators)!=len(components):
        raise ValueError("duplicate component locator")
    slots=[]
    for entity in ids:
        cs=[x for x in components if x["entity_id"]==entity]
        if not cs:
            raise ValueError("unclassified local slot "+entity)
        rule=reference_info(entity,["effect.rule"])
        slots.append(dict(entity_id=entity,component_count=len(cs),model_families=sorted({x["family"] for x in cs}),
                          mechanism_questions=sorted(set(["effect_rule"]+QUESTIONS[entity.removeprefix("ability:")])),
                          rule_candidate_ids=rule["candidate_claim_ids"],rule_reference_scopes=rule["reference_scopes"],rule_state=rule["state"],admitted=False))
    params=[p for x in components for p in x["parameters"]]
    summary=dict(local_only_slots=len(ids),components=len(components),
        component_families=dict(Counter(x["family"] for x in components)),
        slots_by_model_family=dict(Counter(f for x in slots for f in x["model_families"])),
        non_damage_only_slots=[x["entity_id"] for x in slots if "damage" not in x["model_families"]],
        mixed_family_slots=[x["entity_id"] for x in slots if len(x["model_families"])>1],
        parameters=len(params),parameters_with_candidate=sum(bool(x["candidate_claim_ids"]) for x in params),
        schema_mapping_review=sum(x["state"]=="schema_mapping_review" for x in params),
        parameter_states=dict(Counter(x["state"] for x in params)),
        slot_rule_states=dict(Counter(x["rule_state"] for x in slots)),
        mechanism_questions=sum(len(x["mechanism_questions"]) for x in slots),admitted_components=0,admitted_slots=0)
    return dict(summary=summary,slots=slots,components=components)

def current(*,ledger=None,fields=None,record=None):
    root=ROOT.parent
    rec=(load("knowledge/consumer_demand.json") if record is None else record)["component_demand"]
    source=(root/rec["source"]["path"]).read_bytes()
    coverage=(root/rec["source"]["coverage_path"]).read_bytes()
    if blob_sha(source)!=rec["source"]["blob"] or blob_sha(coverage)!=rec["source"]["coverage_blob"]:
        raise ValueError("model declaration source drift; re-review classification")
    ledger=load("knowledge/research.json")["records"] if ledger is None else ledger
    fields=load("knowledge/fields.json") if fields is None else fields
    return classify(source.decode(),json.loads(coverage),ledger,fields["domains"]["ability"])

def refresh(write=False,*,ledger=None,fields=None):
    # Only derived component projection; preserve source provenance and acceptance history.
    path=ROOT/"knowledge/consumer_demand.json"
    record=load("knowledge/consumer_demand.json")
    from tools.consumer_demand import live_demand_updates
    ledger=load("knowledge/research.json")["records"] if ledger is None else ledger
    fields=load("knowledge/fields.json") if fields is None else fields
    result=current(ledger=ledger,fields=fields,record=record)
    live=live_demand_updates(ledger=ledger,record=record)
    changed=(any(record["component_demand"][key]!=value for key,value in result.items()) or
             any(record[key]!=value for key,value in live.items()))
    if changed and write:
        record["component_demand"].update(result)
        record.update(live)
        tmp=path.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(record,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        tmp.replace(path)
    return {"changed":changed,"wrote":bool(changed and write),"summary":result["summary"]}

def main():
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument("--write",action="store_true",help="Regenerate current demand projections; preserve historical evidence")
    parser.add_argument("--check",action="store_true",help="Check projection without changing it")
    args=parser.parse_args()
    if args.write or args.check:
        result=refresh(args.write)
        print(json.dumps(result,ensure_ascii=False,sort_keys=True))
        if result["changed"] and not args.write:
            raise SystemExit(1)
    else:
        print(json.dumps(current(),ensure_ascii=False,sort_keys=True))
if __name__=="__main__":
    main()
