"""Validate submitted observation metadata and content-addressed attachments.

Validation is structural integrity only, not independent verification of a client recording.
"""
import argparse
import hashlib
import json
import math
import re
from pathlib import Path
from .serialization import canonical

ROOT=Path(__file__).resolve().parents[1]
HEX=re.compile(r"[0-9a-f]{64}")
def require(condition,message):
    if not condition:
        raise ValueError(message)

def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))

def group_key(row):
    """Exact condition identity shared by intake and review."""
    return (row["measurement"],row["setup"],row["client_build"],
            canonical(row["conditions"], ensure_ascii=True))

def validate(bundle,protocol,root):
    require(isinstance(bundle,dict) and bundle.get("schema")==1,"bundle schema")
    for k in ("game","patch","mode"):
        require(bundle.get(k)==protocol[k],k+" mismatch")
    rows=bundle.get("observations")
    require(isinstance(rows,list),"observations")
    specs={s["id"]:s for s in protocol["measurements"]}
    seen=set(); digests=set(); groups={}
    for row in rows:
        require(isinstance(row,dict),"observation")
        oid=row.get("id")
        require(isinstance(oid,str) and bool(oid.strip()) and oid not in seen,"duplicate/invalid observation id")
        seen.add(oid)
        metric=row.get("measurement")
        require(isinstance(metric,str) and metric in specs,"unknown measurement")
        spec=specs[metric]
        require(row.get("unit")==spec["unit"],"unit mismatch")
        require(row.get("origin")=="client_recording","only declared client recordings accepted")
        for key in ("setup","client_build","recorded_at"):
            require(isinstance(row.get(key),str) and bool(row[key].strip()),"missing "+key)
        require(isinstance(row.get("conditions"),dict) and bool(row["conditions"]),"missing conditions")
        value=row.get("value")
        if spec["unit"]=="sequence":
            require(isinstance(value,list) and bool(value) and all(isinstance(x,str) and bool(x.strip()) for x in value),"invalid sequence")
        else:
            require(type(value) in (int,float) and math.isfinite(value) and value>=0,"invalid value")
        require(type(row.get("repetition")) is int and row["repetition"]>=1,"invalid repetition")
        path=row.get("attachment")
        digest=row.get("sha256")
        require(isinstance(path,str) and isinstance(digest,str) and HEX.fullmatch(digest),"attachment metadata")
        root=root.resolve()
        file=(root/path).resolve()
        require(file.is_relative_to(root) and file.is_file(),"attachment missing/outside root")
        require(file.stat().st_size>0,"empty attachment")
        with file.open("rb") as stream:
            actual=hashlib.file_digest(stream,"sha256").hexdigest()
        require(actual==digest,"attachment digest mismatch")
        require(digest not in digests,"attachment reused; independent repetitions require distinct recordings")
        digests.add(digest)
        key=group_key(row)
        group=groups.setdefault(key,set())
        require(row["repetition"] not in group,"duplicate repetition")
        group.add(row["repetition"])
    ready=sorted({key[0] for key,reps in groups.items() if len(reps)>=protocol["minimum_repetitions"]})
    return {"status":"pending_independent_review","observations":len(rows),"measurements_with_repeated_recordings":ready,
            "missing_measurements":sorted(set(specs)-set(ready)),"client_verified":0}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("bundle",type=Path)
    parser.add_argument("--attachments",type=Path,required=True)
    a=parser.parse_args()
    try:
        print(json.dumps(validate(read_json(a.bundle),read_json(ROOT/"quality/client_protocol.json"),a.attachments),indent=2))
        return 0
    except (ValueError,TypeError,KeyError,OSError,OverflowError) as exc:
        print(json.dumps({"status":"invalid","error":str(exc)}))
        return 1

if __name__=="__main__":
    raise SystemExit(main())
