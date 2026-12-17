"""Stage private, owner-authorized Champions snapshots. No Drive writes."""
import argparse
import concurrent.futures
import hashlib
import json
from pathlib import Path, PurePosixPath
import os
import tempfile
import zipfile
from champion_extract import atomic_json, SUFFIXES, MAX_IMAGE_BYTES

def parts(name):
    p=PurePosixPath(name.replace("\\","/")).parts
    if len(p)<2 or any(x in {"/",".","..",""} or ":" in x for x in p):
        raise ValueError("unsafe source path: "+name)
    return p

def stage_file(path,data):
    digest=hashlib.sha256(data).hexdigest()
    if path.exists():
        if hashlib.sha256(path.read_bytes()).hexdigest()!=digest:
            raise ValueError("conflicting source bytes: "+str(path))
    else:
        path.parent.mkdir(parents=True,exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
            tmp=Path(f.name);f.write(data)
        os.replace(tmp,path)
    return digest

def stage_zip(archives,target):
    records={}
    for archive in archives:
        with zipfile.ZipFile(archive) as z:
            for item in z.infolist():
                if item.is_dir() or Path(item.filename).suffix.lower() not in SUFFIXES:
                    continue
                p=parts(item.filename)
                if "__MACOSX" in p: continue
                if item.file_size>MAX_IMAGE_BYTES: raise ValueError("oversized image")
                rel=Path(*p[-2:])
                digest=stage_file(target/rel,z.read(item))
                records[rel.as_posix()]={"path":rel.as_posix(),"sha256":digest,"bytes":item.file_size}
    return list(records.values())

def stage_drive(folder,target,workers):
    # Read-only ADC or service account, explicitly provisioned by owner; no browser cookie extraction.
    import google.auth
    from google.auth.transport.requests import AuthorizedSession
    creds,_=google.auth.default(scopes=["https://www.googleapis.com/auth/drive.readonly"])
    api="https://www.googleapis.com/drive/v3/files"
    def children(parent):
        rows=[];token=None
        with AuthorizedSession(creds) as s:
            while True:
                q={"q":"'"+parent+"' in parents and trashed = false","fields":"nextPageToken,files(id,name,mimeType,size,md5Checksum,modifiedTime)","pageSize":1000}
                if token:q["pageToken"]=token
                r=s.get(api,params=q,timeout=60);r.raise_for_status()
                j=r.json();rows.extend(j.get("files",[]));token=j.get("nextPageToken")
                if not token:return rows
    pairs=[]
    for f in children(folder):
        if f["mimeType"]!="application/vnd.google-apps.folder":continue
        for x in children(f["id"]):
            if x["mimeType"].startswith("image/") and Path(x["name"]).suffix.lower() in SUFFIXES:
                p=parts(f["name"]+"/"+x["name"])
                if len(p)!=2:raise ValueError("unexpected nested path")
                pairs.append((Path(*p),x))
    if len({p.as_posix() for p,x in pairs})!=len(pairs):raise ValueError("duplicate source paths")
    def fetch(pair):
        p,x=pair;dest=target/p;md5=x.get("md5Checksum")
        if dest.exists() and md5 and hashlib.md5(dest.read_bytes()).hexdigest()==md5:
            data=dest.read_bytes()
        else:
            with AuthorizedSession(creds) as s:
                r=s.get(api+"/"+x["id"],params={"alt":"media"},timeout=120);r.raise_for_status();data=r.content
        if len(data)>MAX_IMAGE_BYTES or (x.get("size") and len(data)!=int(x["size"])):raise ValueError("size mismatch")
        if md5 and hashlib.md5(data).hexdigest()!=md5:raise ValueError("source hash mismatch")
        return {"path":p.as_posix(),"sha256":stage_file(dest,data),"bytes":len(data),"drive_file_id":x["id"],"modified_time":x.get("modifiedTime")}
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
        return list(pool.map(fetch,pairs))

def validate_snapshot(rows,target,expected=None):
    actual={p.relative_to(target).as_posix() for p in target.rglob("*") if p.is_file() and p.suffix.lower() in SUFFIXES}
    if actual!={r["path"] for r in rows}:raise ValueError("stale/unregistered files in staging")
    if expected is not None and len(rows)!=expected:raise ValueError(f"expected {expected}, staged {len(rows)}")
    return {"files":len(rows),"champions":len({Path(r["path"]).parent.name for r in rows})}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    g=p.add_mutually_exclusive_group(required=True)
    g.add_argument("--zip",nargs="+",type=Path);g.add_argument("--drive-folder")
    p.add_argument("--stage",type=Path,required=True);p.add_argument("--manifest",type=Path,required=True)
    p.add_argument("--expect",type=int);p.add_argument("--workers",type=int,default=8)
    a=p.parse_args()
    rows=stage_zip(a.zip,a.stage) if a.zip else stage_drive(a.drive_folder,a.stage,a.workers)
    metrics=validate_snapshot(rows,a.stage,a.expect)
    atomic_json(a.manifest,{"kind":"private_source_snapshot","metrics":metrics,"files":rows})
    print(json.dumps(metrics),flush=True)
if __name__=="__main__":main()
