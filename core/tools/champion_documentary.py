"""Read-only documentary view of all champions: owner captures, publisher notes and pinned R2.

Joins the 2026-12-23 owner capture dataset with the research ledger and the pinned 7.3g pack.
Captured numbers stay observations; nothing here is admitted as canonical or gameplay verified.
"""
import argparse
import csv
import json
import math
import re
import unicodedata
from collections import Counter,defaultdict
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
DATA="research/champion-ocr/2026-12-23/qa-full"
OUT="knowledge/champion_individual_review.json"
POINTERS="knowledge/champion_scaling_pointers.json"
PACK="../laboratory/core/Rift_Data_Pack_7_3g_v10_4_5_R2.json"
KNOWLEDGE="../laboratory/core/Rift_Champion_Knowledge_v10_4_5_R2.json"
MECHANICS="knowledge/champion_mechanics.json"
CAPTURE_PATCH="7.3h"          # dated 2026-12-17, after the 7.3h note and before the 7.3i note
PIN_PATCH="7.3g"
SLOTS=("P","Q","W","E","R")
IDENTITY={"rek-sai":"reksai"}
# Exact short labels only. (label, is_percentage) -> existing Core field.
FIELDS={("hoi chieu",False):"cooldown.by_rank",("tieu hao",False):"cost.by_rank",
        ("sat thuong co ban",False):"damage.base_by_rank",("la chan",False):"shield.base_by_rank",
        ("hoi mau",False):"healing.base_by_rank",("lam cham",True):"slow.ratio_by_rank",
        ("tdd",True):"buff.attack_speed_by_rank"}
SCALAR={"cooldown.by_rank":"cooldown","cost.by_rank":"cost"}
STATS={"stats.base_attack_damage":("ad",0),"stats.attack_damage_growth":("ad",1),"stats.base_health":("hp",0),
       "stats.health_growth":("hp",1),"stats.base_armor":("armor",0),"stats.armor_growth":("armor",1),
       "stats.base_magic_resistance":("mr",0),"stats.magic_resistance_growth":("mr",1),"stats.base_mana_regen":("manaRegen",0)}
PUBLISHED_UNITS={"stats.base_movement_speed_published":"ms","stats.base_attack_range_published":"attack_range"}
PARENT=re.compile(r"(ability:.+?-[pqwer])(?:-[a-z]+|[qwe])?")  # reksai-q-burrowed and hwei-qe belong to their Q
# Community term -> Core field. Used only when the owner capture shows the same percentage.
TERMS={"ap":"damage.ap_ratio","bonusAD":"damage.bonus_ad_ratio","totalAD":"damage.attack_damage_ratio"}
# This note is about the storm's lasting damage; the capture shows that 35% in its own clause.
OTHER_COMPONENT={"7.3f-viktor-r-dot-ap"}
SUPPORTED=("agrees","older_value_agrees","superseded")
VALUE_TAGS=("damage_magic","damage_physical","damage_true","damage_unspecified","heal","shield")

def load(path):
    return json.loads((ROOT/path).read_text(encoding="utf-8"))

def plain(text):
    text=unicodedata.normalize("NFD",text.lower().replace("đ","d"))
    return "".join(c for c in text if unicodedata.category(c)!="Mn").strip()

def slug(name):
    value=re.sub(r"[^a-z0-9]+","-",plain(name)).strip("-")
    return IDENTITY.get(value,value)

def entity(name,skill):
    form,_,slot=skill.rpartition("_")
    return "ability:"+slug(name)+"-"+slot.lower(),form.lower() or None

def parse_number(token):
    """Client number: comma decimals, a point before exactly three digits groups thousands."""
    if re.fullmatch(r"[1-9]\d{0,2}(\.\d{3})+",token): return int(token.replace(".",""))
    if re.fullmatch(r"\d+([.,]\d+)?",token):
        value=float(token.replace(",",".")); return int(value) if value.is_integer() else value
    raise ValueError("unsupported number: "+token)

def parse_series(raw):
    tokens=raw.split("|"); percent={t.endswith("%") for t in tokens}
    if len(percent)!=1: raise ValueError("mixed units: "+raw)
    percent=percent.pop(); values=[parse_number(t.rstrip("%") if percent else t) for t in tokens]
    return ([round(v/100,8) for v in values] if percent else values),percent

def core_field(label,percent):
    return FIELDS.get((plain(label),percent))

def patch_key(patch):
    m=re.fullmatch(r"(\d+)\.(\d+)([a-z]?)",patch)
    return (int(m[1]),int(m[2]),m[3]) if m else None

def recent(patch):
    """Published after the pinned pack, whatever the patch is called."""
    key=patch_key(patch); return bool(key and key>patch_key(PIN_PATCH))

def same(a,b):
    a=a if isinstance(a,list) else [a]; b=b if isinstance(b,list) else [b]
    if len(a)==1: a=a*len(b)
    if len(b)==1: b=b*len(a)
    return len(a)==len(b) and all(abs(x-y)<1e-6 for x,y in zip(a,b))

def against_publisher(captured,ref):
    if ref is None: return "no_reference"
    if patch_key(ref["patch"])>patch_key(CAPTURE_PATCH):
        if ref["before"] is not None and same(captured,ref["before"]): return "superseded"
        return "agrees" if same(captured,ref["value"]) else "conflict"
    equal=same(captured,ref["value"])
    if patch_key(ref["patch"])[:2]!=patch_key(CAPTURE_PATCH)[:2]: return "older_value_agrees" if equal else "older_value_differs"
    return "agrees" if equal else "conflict"

def against_inherited(captured,value):
    if value is None: return "absent"
    if same(captured,value): return "equal"
    v=value*len(captured) if len(value)==1 else value
    # The pinned pack dropped the decimals of many cooldowns (9.5 became 9).
    if len(v)==len(captured) and all(math.floor(a+1e-9)==b for a,b in zip(captured,v)): return "truncated_in_inherited"
    return "differs"

def rows(prefix):
    out=[]
    for path in sorted((ROOT/DATA).glob(prefix+"-*.csv")):
        with path.open(encoding="utf-8",newline="") as f: out+=list(csv.DictReader(f))
    return out

def inputs():
    return {"ranks":rows("rank-effective"),"clauses":rows("mechanic-candidates"),"skills":rows("skill-index"),"visual":load(DATA+"/visual-mechanics.json")["skills"],
            "names":{c["champion"]:c["R2_key"] for c in load(DATA+"/inherited-crosswalk.json")["champions"]},
            "ledger":load("knowledge/research.json"),"changes":load("patches/reported_changes.json")["changes"],
            "pointers":load(POINTERS),"mechanics":load(MECHANICS),"pack":load(PACK),"knowledge":load(KNOWLEDGE)["champions"]}

def references(data):
    """Newest dated publisher record per entity/field, standard balance only."""
    before={c["claim_id"]:c["before"] for c in data["changes"]}
    best={}
    for r in data["ledger"]["records"]:
        if (r["domain"] not in ("champion","ability") or r["source_id"]!="riot_global" or r["mode"] in ("aaa_aram","aram")
                or r["value"] is None or r["id"] in OTHER_COMPONENT or patch_key(r["patch"]) is None): continue
        key=(r["entity_id"],r["field"]); old=best.get(key)
        if old is None or patch_key(r["patch"])>patch_key(old["patch"]):
            best[key]={"id":r["id"],"patch":r["patch"],"value":r["value"],"before":before.get(r["id"])}
    by_entity=defaultdict(dict)
    for (e,f),r in best.items(): by_entity[e][f]=r
    return by_entity

def parent(eid):
    m=PARENT.fullmatch(eid); return m and m[1]

def note_key(slot):
    return slot["entity_id"]+("|"+slot["form"] if slot["form"] else "")

def current_note(data,key):
    """The reviewed capture note, a community answer where the capture leaves a question, or the rewrite after a newer official change."""
    doc=data["mechanics"]; note=doc["notes"].get(key); extra=doc["supplements"]
    if not note: return note
    note={**note,"patch":doc["capture_patch"]}
    if key in extra["notes"]: note.pop("open",None); note.update(text=extra["notes"][key],patch=extra["patch"],source=extra["source"])
    return {**note,**doc["updates"].get(key,{})}

def stale_notes(data):
    """Notes that an official change after the capture has made outdated and nobody has rewritten yet."""
    doc=data["mechanics"]; late=defaultdict(set)
    for c in data["changes"]:
        if c["mode"]=="standard_balance" and patch_key(c["patch"]) and patch_key(c["patch"])>patch_key(doc["capture_patch"]): late[parent(c["entity_id"])].add(c["claim_id"])
    return sorted(k for k in doc["notes"] if late.get(k.split("|")[0],set())-set(doc["updates"].get(k,{}).get("claim_ids",())))

def attack_speed(name,data):
    """Attacks per second without items at level 1 and 15."""
    pack=data["pack"]; own=pack["combat"]["attackSpeed"].get(name); extra=data["mechanics"]["supplements"]
    if own is None: return {**extra["attack_speed"]["champion:"+slug(name)],"source":extra["source"]}
    at=lambda level: round(own["base"]+own["ratio"]*(own["bonus"]+own["growth"]*sum(pack["growth"][:level])),3)
    return {"level_1":at(1),"level_15":at(15),**{k:own[k] for k in ("base","ratio","bonus","growth")},"source":"pinned_7_3g"}

def current_stats(stats,changes):
    """Pinned base stats with every later official change applied."""
    out={k:list(v) if isinstance(v,list) else v for k,v in stats.items()}
    for c in changes:
        if not c["applies_after_pin"]: continue
        key,i=STATS.get(c["field"],(None,None))
        if key and out[key]: out[key][i]=c["value"]
        else: out[PUBLISHED_UNITS.get(c["field"],c["field"])]=round(c["value"]*100) if c["field"] in PUBLISHED_UNITS else c["value"]
    return out

def base_stats(name,data,refs):
    stats=data["pack"]["stats"][name]; changes=[]
    for field,ref in sorted(refs["champion:"+slug(name)].items()):
        if not field.startswith("stats."): continue
        late=recent(ref["patch"]); pin=None; state="not_in_pinned_pack"
        if field in STATS: key,i=STATS[field]; pin=stats[key][i] if stats[key] else None
        elif field=="stats.base_movement_speed_published": pin=stats["ms"]/100
        if pin is not None:
            basis=ref["before"] if late else ref["value"]
            equal=basis is not None and same(basis,pin); series=patch_key(ref["patch"])[:2]==patch_key(CAPTURE_PATCH)[:2]
            state="basis_missing" if basis is None else ("" if series else "older_value_")+("matches" if equal else "differs")
        if late or state!="not_in_pinned_pack":
            changes.append({"field":field,"claim_id":ref["id"],"patch":ref["patch"],"value":ref["value"],"pinned_7_3g":pin,"pinned_check":state,"applies_after_pin":late})
    current={**current_stats(stats,changes),"attack_speed":attack_speed(name,data)}
    seen=data["pack"]["champion1045"]["attackMeta"].get(name)
    if seen: current.setdefault("attack_range",seen["range"])
    return {"current":current,"pinned_fields":sorted(k for k,v in stats.items() if v is not None),"pinned_null_fields":sorted(k for k,v in stats.items() if v is None),
            "publisher_changes":changes}

def build(data):
    refs=references(data); subs=defaultdict(list)
    for e in refs: subs[parent(e)].append(e)
    ranks=defaultdict(list); visual=defaultdict(list); skills=defaultdict(list)
    for r in data["ranks"]: ranks[r["champion"],r["skill"]].append(r)
    for v in data["visual"]: visual[v["champion"],v["skill"]]+=v["effects"]
    for s in data["skills"]: skills[s["champion"]].append(s)
    formulas={(slug(c["name"]),a["slot"]) for c in data["knowledge"] for a in c["abilities"] if a["scaling"]["components"]}
    champions=[]
    for shown in sorted(skills,key=lambda n:slug(data["names"][n])):
        name=data["names"][shown]; pack={a["slot"]:a for a in data["pack"]["abilities"][name]}; slots=[]
        for s in sorted(skills[shown],key=lambda x:(SLOTS.index(x["skill"].split("_")[-1]),x["skill"])):
            eid,form=entity(name,s["skill"]); slot=s["skill"].split("_")[-1]; known=refs[eid]; tags=set(s["mechanic_tags"].split("|"))
            inherited={"cooldown.by_rank":pack[slot]["cd"],"cost.by_rank":(pack[slot]["cost"] or {}).get("values")}
            found=defaultdict(list); unmapped=[]
            for r in ranks[shown,s["skill"]]:
                values,percent=parse_series(r["rank_values"]); field=core_field(r["label_vi"],percent)
                if field: found[field].append((r["row_id"],values))
                else: unmapped.append(r["row_id"])
            residuals=set(); fields={}
            for field in [f for f,x in found.items() if len(x)>1]:
                unmapped+=[i for i,_ in found.pop(field)]; residuals.add("repeated_label_needs_variant_review")
            header=s["tooltip_header_cooldown_candidate"]; key=note_key({"entity_id":eid,"form":form}); note=current_note(data,key)
            reviewed=data["mechanics"]["reviewed_cooldowns"]; seen=key in reviewed and "cooldown.by_rank" not in found
            if seen and reviewed[key] is not None: found["cooldown.by_rank"]=[(None,[reviewed[key]])]
            if slot!="P" and not seen and "cooldown.by_rank" not in found and header and "repeated_label_needs_variant_review" not in residuals:
                found["cooldown.by_rank"]=[(None,[parse_number(header)])]
            confirmed={} if form else data["pointers"]["confirmed"].get(eid,{})
            for field,value in confirmed.get("terms",{}).items(): found[field]=[(None,[value])]
            for field,[(row,values)] in found.items():
                ref=known.get(field)
                if ref is None or (SCALAR.get(field) in known and patch_key(known[SCALAR[field]]["patch"])>patch_key(ref["patch"])):
                    ref=known.get(SCALAR.get(field)) or ref
                state=against_publisher(values,ref)
                if form: state="no_reference" if ref is None else "form_not_separated"
                pinned="not_applicable" if field not in inherited else "form_not_separated" if form else against_inherited(values,inherited[field])
                take=ref["value"] if state=="superseded" else values
                # A cooldown read only from the tooltip header needs a second source: that OCR has known misreads.
                if field=="cooldown.by_rank" and not row and not seen and state not in SUPPORTED and pinned not in ("equal","truncated_in_inherited"):
                    take=None; residuals.add("header_cooldown_needs_review")
                fields[field]={"row_id":row,"captured":values,"publisher_state":state,"claim_id":ref["id"] if ref else None,"publisher_patch":ref["patch"] if ref else None,
                               "inherited_state":pinned,"reference_value":take,"reference_patch":ref["patch"] if state=="superseded" else None if take is None else CAPTURE_PATCH+" capture"}
                if state=="conflict": residuals.add("publisher_conflict")
                if pinned=="differs" and take is not None and state not in SUPPORTED: residuals.add("inherited_value_differs")
            linked={f["claim_id"] for f in fields.values()}
            only={f:{"claim_id":r["id"],"patch":r["patch"],"value":r["value"]} for f,r in sorted(known.items()) if recent(r["patch"]) and r["id"] not in linked}
            # Named sub-abilities (Hwei spells, burrowed Rek'Sai) stay separate and are listed on their parent slot.
            for sub in [e for e in subs[eid] if e!=eid]:
                only.update({sub+"#"+f:{"claim_id":r["id"],"patch":r["patch"],"value":r["value"]} for f,r in sorted(refs[sub].items()) if recent(r["patch"])})
            ratio=["owner_capture_confirmed"] if confirmed else []
            if any(re.search(r"(^|[._])(ap|ad|attack_damage|health|max_health|armor)_ratio|formula",f) for f in known): ratio.append("publisher")
            if (slug(name),slot) in formulas: ratio.append("pinned_7_3g")
            if any("ratio" in k for e in visual[shown,s["skill"]] for k in e["parameters"]): ratio.append("owner_capture_reviewed")
            pointer=None if form else data["pointers"]["matched"].get(eid)
            if note and note.get("open"): residuals.add("capture_leaves_a_question")
            elif note: ratio.append("community_reference" if "source" in note else "owner_capture_note")
            elif tags&set(VALUE_TAGS) and not ratio: residuals.add("scaling_ratio_unresolved")
            if slot!="P" and not seen and "cooldown.by_rank" not in fields and "repeated_label_needs_variant_review" not in residuals: residuals.add("cooldown_unresolved")
            if slot!="P" and not s["stats_refs"]: residuals.add("rank_table_not_captured")
            other=data["mechanics"]["supplements"]["alternate_forms"].get(eid)
            if slug(name)=="reksai" and slot in "QWE" and not other: residuals.add("alternate_form_incomplete")
            if unmapped and "repeated_label_needs_variant_review" not in residuals: residuals.add("labels_outside_core_fields")
            slots.append({"entity_id":eid,"form":form,"note":note,"alternate_form":other,"description_ref":s["description_ref"],"stats_refs":s["stats_refs"],"fields":fields,
                          "publisher_only":only,"scaling_sources":ratio,"community_pointer":pointer,"unmapped_rows":sorted(unmapped),"residuals":sorted(residuals)})
        champions.append({"entity_id":"champion:"+slug(name),"champion":name,"base_stats":base_stats(name,data,refs),"slots":slots})
    return {"as_of":data["ledger"]["as_of"],"expected_rows":sorted(r["row_id"] for r in data["ranks"]),"stale_notes":stale_notes(data),"champions":champions}

def find(full,eid,form=None):
    return next(s for c in full["champions"] for s in c["slots"] if s["entity_id"]==eid and s["form"]==form)

def champion(full,name):
    return next(c for c in full["champions"] if slug(c["champion"])==slug(name))

def acceptance(full):
    slots=[s for c in full["champions"] for s in c["slots"]]
    routed=sorted([f["row_id"] for s in slots for f in s["fields"].values() if f["row_id"]]+[i for s in slots for i in s["unmapped_rows"]])
    checks={"roster_144":len({c["entity_id"] for c in full["champions"]})==144,
            "five_slots_each":all({s["entity_id"][-1] for s in c["slots"]}==set("pqwer") for c in full["champions"]),
            "every_slot_has_captured_description":bool(slots) and all(s["description_ref"] for s in slots),
            "every_slot_has_reviewed_note":all(s["note"] for s in slots),
            "mechanics_cover_newest_patch":full["stale_notes"]==[],
            "every_captured_row_routed_once":routed==full["expected_rows"],
            "base_stats_present":all(len(c["base_stats"]["pinned_fields"])>=6 for c in full["champions"]),
            "pinned_base_stats_agree_with_publisher":not any(x["pinned_check"]=="differs" for c in full["champions"] for x in c["base_stats"]["publisher_changes"])}
    return {"state":"bounded_individual_documentary_review_accepted" if all(checks.values()) else "incomplete","checks":checks}

def receipt(full):
    slots=[s for c in full["champions"] for s in c["slots"]]; fields=[(s,k,f) for s in slots for k,f in s["fields"].items()]
    pick=lambda state:[{"entity_id":s["entity_id"],"field":k,"captured":f["captured"],"claim_id":f["claim_id"],"publisher_patch":f["publisher_patch"]} for s,k,f in fields if f["publisher_state"]==state]
    count=lambda values:dict(sorted(Counter(values).items()))
    metrics={"champions":len(full["champions"]),"skill_records":len(slots),"captured_rows":len(full["expected_rows"]),
             "rows_in_core_fields":sum(bool(f["row_id"]) for *_,f in fields),"rows_kept_unmapped":sum(len(s["unmapped_rows"]) for s in slots),
             "header_only_cooldowns":sum(k=="cooldown.by_rank" and not f["row_id"] for _,k,f in fields),"fields":count(k for _,k,_ in fields),
             "publisher_states":count(f["publisher_state"] for *_,f in fields),"inherited_states":count(f["inherited_state"] for *_,f in fields),
             "recent_publisher_only_fields":sum(len(s["publisher_only"]) for s in slots),"base_stat_checks":count(x["pinned_check"] for c in full["champions"] for x in c["base_stats"]["publisher_changes"]),
             "attack_range_known":sorted(c["entity_id"] for c in full["champions"] if "attack_range" in c["base_stats"]["current"]),
             "scaling_sources":count("+".join(s["scaling_sources"]) or "none" for s in slots),"residuals":count(r for s in slots for r in s["residuals"]),"canonical_admissions":0}
    return {"schema":1,"as_of":full["as_of"],"kind":"individual_champion_documentary_review","capture_patch_context":CAPTURE_PATCH,
            "sources":[DATA,MECHANICS,"knowledge/research.json","patches/reported_changes.json",PACK[3:],KNOWLEDGE[3:]],
            "limits":["Owner captures are the best source for the patch they were taken on (7.3h, 2026-12-13 to 17) and go out of date; every later official change overrides them.",
                      "Exact client build and region are not recorded. A detail the capture leaves open is listed, never guessed.",
                      "Champion with item, rune or spell is a later phase. No in-game reproduction was performed."],
            "gameplay_verified":False,"acceptance":acceptance(full),"metrics":metrics,"superseded_by_newer_note":pick("superseded"),"publisher_conflicts":pick("conflict"),
            "inherited_differences":[{"entity_id":s["entity_id"],"field":k,"row_id":f["row_id"]} for s,k,f in fields if f["inherited_state"]=="differs"],
            "champions":[{"entity_id":c["entity_id"],"slots":[{"slot":(s["form"]+"_" if s["form"] else "")+s["entity_id"][-1],"fields":sorted(s["fields"]),"scaling":s["scaling_sources"],"residuals":s["residuals"]} for s in c["slots"]]} for c in full["champions"]]}

def encode(value):
    """Readable but compact: one line per list entry."""
    out=[]
    for k,v in value.items():
        body="[\n"+",\n".join("    "+json.dumps(x,ensure_ascii=False) for x in v)+"\n  ]" if isinstance(v,list) and v else json.dumps(v,ensure_ascii=False,indent=2).replace("\n","\n  ")
        out.append("  "+json.dumps(k)+": "+body)
    return "{\n"+",\n".join(out)+"\n}\n"

def confirm_terms(ability,first_rank,clauses):
    """Ratios whose percentage stands in the same captured clause as the rank-one base damage.

    The number is the owner capture's own; the community entry only says which stat it belongs to.
    """
    terms=ability.get("scaling") or {}
    if not terms or not set(terms)<=set(TERMS) or ability.get("scalingByRank"): return None
    for c in clauses:
        flat=set(); percent=set()
        for token in c["numeric_tokens"].split("|"):
            try: (percent if token.endswith("%") else flat).add(parse_number(token.rstrip("%")))
            except ValueError: pass
        if first_rank in flat and all(any(abs(p/100-v)<1e-6 for p in percent) for v in terms.values()):
            return {"clause":c["source_ref"]+"#"+c["clause_index"],"terms":{TERMS[k]:v for k,v in sorted(terms.items())}}
    return None

def match_pointers(full,external,clauses,names):
    """Name the community ability whose base damage equals the owner capture; keep only confirmed ratios."""
    by=defaultdict(list); matched={}; confirmed={}; tally=Counter(); text=defaultdict(list)
    for c in clauses: text[entity(names[c["champion"]],c["skill"])].append(c)
    for c in external:
        for a in c["abilities"]: by[slug(c["name"]),a["id"].rsplit("_",1)[-1][:1]].append(a)
    for c in full["champions"]:
        for s in c["slots"]:
            f=s["fields"].get("damage.base_by_rank")
            if not f or s["form"]: continue
            found=by[c["entity_id"].split(":")[1],s["entity_id"][-1]]
            hits=[a for a in found if a.get("base") and same(f["captured"],a["base"])]
            tally["equal" if hits else "differs" if found else "no_candidate"]+=1
            if len(hits)!=1: continue
            matched[s["entity_id"]]=hits[0]["id"]; proof=confirm_terms(hits[0],f["captured"][0],text[s["entity_id"],None])
            if proof: confirmed[s["entity_id"]]=proof
    return {"tally":dict(sorted(tally.items())),"matched":dict(sorted(matched.items())),"confirmed":dict(sorted(confirmed.items()))}

def refresh(write=False,ledger=None):
    data=inputs() if ledger is None else dict(inputs(),ledger=ledger)
    value=receipt(build(data)); path=ROOT/OUT
    changed=not path.exists() or json.loads(path.read_text(encoding="utf-8"))!=value
    if write and changed: path.write_text(encode(value),encoding="utf-8")
    return {"changed":changed,"acceptance":value["acceptance"]["state"],"metrics":value["metrics"]}

def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument("--write",action="store_true"); p.add_argument("--champion"); a=p.parse_args()
    if a.champion: print(json.dumps(champion(build(inputs()),a.champion),ensure_ascii=False,indent=2)); return
    result=refresh(a.write); print(json.dumps(result,sort_keys=True))
    if result["changed"] and not a.write: raise SystemExit(1)
if __name__=="__main__":
    main()
