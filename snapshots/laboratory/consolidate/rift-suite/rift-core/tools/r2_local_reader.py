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

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("source_root",type=Path,help="existing authorized Rift-Laboratory checkout")
    args=parser.parse_args()
    manifest=json.loads(MANIFEST.read_text(encoding="utf-8"))
    audit=json.loads((ROOT/"baseline/r2_structural_audit.json").read_text(encoding="utf-8"))
    k,p=read_originals(args.source_root,manifest)
    print(json.dumps(check_audit(k,p,audit,manifest),sort_keys=True))
if __name__=="__main__":
    main()
