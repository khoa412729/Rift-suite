"""Read the owner's existing pinned R2 originals in place. No network, copy, or write."""
import argparse
import hashlib
import json
from collections import Counter
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
MANIFEST=ROOT/"baseline/r2_manifest.json"
PATHS=("core/Rift_Champion_Knowledge_v10_4_5_R2.json","core/Rift_Data_Pack_7_3g_v10_4_5_R2.json")
MAX_BYTES=4*1024*1024
def require(ok,msg):
    if not ok:
        raise ValueError(msg)
def read_originals(source_root,manifest):
    require(manifest["patch"]=="7.3g" and manifest["baseline"]=="R2","unsupported baseline")
    require(tuple(f["path"] for f in manifest["files"])==PATHS,"unexpected paths")
    source_root=Path(source_root).resolve()
    require(source_root!=ROOT.resolve(),"use original source checkout, not a raw copy inside Core")
    result=[]
    for f in manifest["files"]:
        path=(source_root/f["path"]).resolve()
        require(path.is_relative_to(source_root) and path.is_file(),"missing or external original")
        require(type(f["bytes"]) is int and 0<f["bytes"]<=MAX_BYTES and path.stat().st_size==f["bytes"],"byte length mismatch")
        raw=path.read_bytes()
        require(len(raw)==f["bytes"] and hashlib.sha256(raw).hexdigest()==f["sha256"],"SHA-256 mismatch")
        require(hashlib.sha1(("blob "+str(len(raw))+"\0").encode()+raw).hexdigest()==f["blob"],"git blob mismatch")
        obj=json.loads(raw)
        require(isinstance(obj,dict),"invalid R2 JSON")
        result.append(obj)
    k,p=result
    require(k["patch"]==p["targetPatch"]==manifest["patch"],"patch mismatch")
    require(k["revision"]==2 and k["version"]=="10.4.5","unexpected knowledge revision")
    return k,p

def shape(v):
    if v is None:
        return "null"
    if isinstance(v,list):
        return "array_"+str(len(v))
    if type(v) in (int,float):
        return "number"
    return type(v).__name__

def structural(k,p):
    slots=[a for c in k["champions"] for a in c["abilities"]]
    names={c["name"] for c in k["champions"]}
    stats=set(p["stats"])
    abilities=set(p["abilities"])
    require(len(names)==len(k["champions"]),"duplicate champion")
    return {"knowledge":{"champions":len(names),"ability_slots":len(slots),"slot_status":dict(Counter(a["status"] for a in slots)),"slot_execution":dict(Counter(a["execution"] for a in slots))},
        "pack":{"stats_champions":len(stats),"ability_champions":len(abilities),"ability_slot_counts":dict(Counter(str(len(a)) for a in p["abilities"].values())),"stats_without_abilities":len(stats-abilities),"abilities_without_stats":len(abilities-stats),"stats_only_relative_to_knowledge":len(stats-names),"knowledge_only_relative_to_stats":len(names-stats),
        "stats_shapes":{f:dict(Counter(shape(r.get(f)) for r in p["stats"].values())) for f in ("hp","ad","armor","mr","mana","hpRegen","manaRegen","ms")},
        "items":len(p["items"]),"item_status":dict(Counter(r["status"] for r in p["items"].values())),"runes":len(p["runes"]),"sections":{f:len(p[f]) for f in ("growth","patch","combat","purchaseAudit1041","economy1043","mechanisms1044","champion1045","sources")}}}

def check_audit(k,p,audit,manifest):
    require(audit["source_commit"]==manifest["commit"] and audit["source_blobs"]==[f["blob"] for f in manifest["files"]],"audit pin mismatch")
    result=structural(k,p)
    require(all(result[key]==audit[key] for key in result),"structural audit drift")
    return {"original_integrity":"PASS","structural_audit":"PASS","evidence":"inherited","canonical_release":"BLOCKED",**result}


# On-demand research access: only metadata and a single numeric value; never export raw R2.
def _slug(name):
    import re
    return re.sub(r"[^a-z0-9]+","-",name.lower()).strip("-")

def inherited_index(k,p):
    """Index immutable source locations in memory, not a persisted data copy."""
    index={}
    def add(entity,blob_index,path):
        require(entity not in index,"ambiguous normalized R2 identity: "+entity)
        index[entity]=(blob_index,path)
    for ci,c in enumerate(k["champions"]):
        name=c["name"]
        add("champion:"+_slug(name),0,["champions",ci])
        require({a["slot"] for a in c["abilities"]}==set("PQWER"),"unexpected ability slots")
        for ai,a in enumerate(c["abilities"]):
            add("ability:"+_slug(name)+"-"+a["slot"].lower(),0,["champions",ci,"abilities",ai])
    for domain,section in (("item","items"),("rune","runes")):
        for name in p[section]:
            add(domain+":"+_slug(name),1,[section,name])
    for section in ("combat","economy1043","mechanisms1044","purchaseAudit1041"):
        add("r2_section:"+section.lower(),1,[section])
    return index

def _resolve(obj,path):
    for key in path:
        obj=obj[key]
    return obj

def inherited_query(k,p,manifest,entity,field,*,_index=None):
    """Exact identity and field lookup; inherited scope never becomes canonical.
    A numeric scalar or rank series can be read internally; text/compound values
    expose only their exact source pointer and shape. No fallback to other entities.
    """
    idx=inherited_index(k,p) if _index is None else _index
    result={"entity_id":entity,"field":field,"evidence":"inherited","baseline_patch":manifest["patch"],
            "scope":"ranked_inherited_unverified","canonical_value":None,"runtime_activation_allowed":False}
    if entity not in idx:
        return dict(result,state="unknown_identity")
    i,path=idx[entity]
    obj=_resolve((k,p)[i],path)
    if entity.startswith("champion:") and field.startswith("stats."):
        name=obj["name"]
        if name not in p["stats"]:
            return dict(result,state="unknown_field")
        i,path,obj=1,["stats",name],p["stats"][name]
        field=field.split(".",1)[1]
    elif entity.startswith("ability:"):
        if field.startswith("scaling.components."):
            parts=field.split(".")
            if len(parts) not in (4,5) or not parts[2].isdigit():
                return dict(result,state="unknown_field")
            components=obj.get("scaling",{}).get("components",[])
            n=int(parts[2])
            if n>=len(components):
                return dict(result,state="unknown_field")
            component=components[n]
            result.update(component_patch=component.get("patch"),component_status=component.get("status"),
                          component_kind=component.get("kind"))
            path=path+["scaling","components",n]
            obj=component
            if len(parts)==4 and parts[3] in ("base","condition","status","kind","patch"):
                field=parts[3]
            elif len(parts)==5 and parts[3]=="terms":
                path=path+["terms"]
                obj=component.get("terms",{})
                field=parts[4]
            else:
                return dict(result,state="unknown_field")
        elif field not in ("cooldown","cost","range","cc","duration","scaling","execution","status"):
            return dict(result,state="unknown_field")
    elif entity.startswith("item:"):
        if field.startswith("stats.") and field.count(".")==1:
            path=path+["stats"]
            obj=obj.get("stats",{})
            field=field.split(".",1)[1]
        elif field not in ("gold","stats","effect","recipe","category","status"):
            return dict(result,state="unknown_field")
    elif entity.startswith("rune:"):
        if field!="reference":
            return dict(result,state="unknown_field")
        obj={"reference":obj}
    elif entity.startswith("r2_section:") and field in ("sources","assumptions"):
        return dict(result,state="unknown_field")
    if not isinstance(obj,dict) or field not in obj:
        return dict(result,state="unknown_field")
    raw=obj[field]
    pointer=path if entity.startswith("rune:") else path+[field]
    status=None
    if isinstance(raw,dict) and "value" in raw and "status" in raw:
        status=raw["status"]
        raw=raw["value"]
        pointer=pointer+["value"]
    known=raw is not None and status!="unknown" and raw!=[] and raw!={}
    if entity.startswith("item:") and raw == "":
        known=False
    if isinstance(raw,dict) and raw.get("status")=="unknown":
        known=False
    def numeric(v):
        return type(v) in (int,float)
    scalar=raw if known and (numeric(raw) or isinstance(raw,list) and raw and all(numeric(x) for x in raw)) else None
    return dict(result,state="inherited_reference" if known else "unknown_value",
                source_blob=manifest["files"][i]["blob"],source_path=manifest["files"][i]["path"],locator=pointer,
                inherited_status=status,value_shape=shape(raw),numeric_value=scalar)

def inherited_summary(k,p,manifest):
    from collections import Counter
    index=inherited_index(k,p)
    return {"entities_by_domain":dict(Counter(x.split(":")[0] for x in index)),
            "baseline_blobs":[f["blob"] for f in manifest["files"]],"evidence":"inherited",
            "release":"BLOCKED","canonical_values":0,"raw_copy":False}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("source_root",type=Path,help="existing authorized Rift-Laboratory checkout")
    parser.add_argument("--entity")
    parser.add_argument("--field")
    parser.add_argument("--inherited-summary",action="store_true")
    args=parser.parse_args()
    if bool(args.entity)!=bool(args.field) or (args.inherited_summary and args.entity):
        parser.error("use --entity with --field, or --inherited-summary")
    manifest=json.loads(MANIFEST.read_text(encoding="utf-8"))
    audit=json.loads((ROOT/"baseline/r2_structural_audit.json").read_text(encoding="utf-8"))
    k,p=read_originals(args.source_root,manifest)
    check_audit(k,p,audit,manifest)
    result=inherited_query(k,p,manifest,args.entity,args.field) if args.entity else inherited_summary(k,p,manifest) if args.inherited_summary else check_audit(k,p,audit,manifest)
    print(json.dumps(result,sort_keys=True))
if __name__=="__main__":
    main()
