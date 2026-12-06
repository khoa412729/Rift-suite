"""Standalone reference-only reader: standard library only, no network or writes."""
import argparse
import hashlib
import io
import json
import zipfile
from pathlib import Path

MAX_BYTES=16*1024*1024
MANIFEST="bundle-manifest.json"
ALLOWED=frozenset((
 "baseline/r2_manifest.json","baseline/r2_coverage.json","baseline/r2_deep_audit.json",
 "sources/registry.json","sources/rights_review.json","sources/use_policy.json",
 "knowledge/contract.json","knowledge/fields.json","knowledge/research.json",
 "patches/lineage.json","patches/reported_changes.json","knowledge/comparison_audit.json",
 "knowledge/research_summary.json","docs/EVIDENCE_GUIDE.md","integration/consumer_contract.json","knowledge/quality_audit.json","evidence/verification_queue.json","patches/publications.json","patches/history_audit.json","knowledge/field_presence.json","baseline/owner_authorization.json","baseline/r2_structural_audit.json","integration/snapshot_contract.json",
))
def require(ok,msg):
    if not ok:
        raise ValueError(msg)
def digest(data):
    return hashlib.sha256(data).hexdigest()
def open_reference(raw, expected_sha256):
    require(type(raw) is bytes and 0<len(raw)<=MAX_BYTES,"invalid bundle size")
    require(isinstance(expected_sha256,str) and digest(raw)==expected_sha256,"trusted external digest mismatch")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        infos=z.infolist()
        names=[i.filename for i in infos]
        require(len(names)==len(set(names)) and set(names)==ALLOWED|{MANIFEST},"unexpected contents")
        require(all(i.file_size>=0 for i in infos) and sum(i.file_size for i in infos)<=MAX_BYTES,"uncompressed size exceeds limit")
        m=json.loads(z.read(MANIFEST))
        require(m.get("schema")==1 and m.get("kind")=="internal_reference_only" and m.get("release")=="BLOCKED" and m.get("client_verification")=="NOT_PERFORMED","unsafe manifest")
        require(set(m["files"])==ALLOWED,"unexpected manifest files")
        for name in ALLOWED:
            data=z.read(name)
            require(m["files"][name]=={"bytes":len(data),"sha256":digest(data)},"entry digest mismatch")
        ledger=json.loads(z.read("knowledge/research.json"))
        contract=json.loads(z.read("integration/consumer_contract.json"))
        pins=json.loads(z.read("baseline/r2_manifest.json"))
        require(ledger["schema"]==1 and contract["status"]=="reference_reader_pilot_only","unsupported contract")
        require(contract["baseline"]["patch"]==pins["patch"] and contract["baseline"]["commit"]==pins["commit"] and contract["baseline"]["repository"]==pins["repository"],"baseline mismatch")
        require(contract["baseline"]["files"]==[{k:r[k] for k in ("path","blob","sha256")} for r in pins["files"]],"baseline pin mismatch")
        require(len({r["id"] for r in ledger["records"]})==len(ledger["records"]),"duplicate claim")
        return ledger,contract

def query(ledger,entity,field,patch,region,mode):
    require(all(isinstance(v,str) and v.strip() for v in (entity,field,patch,region,mode)),"scope required")
    records=[r for r in ledger["records"] if r["entity_id"]==entity and r["field"]==field]
    exact=[r for r in records if all(r[k]==v for k,v in (("patch",patch),("region",region),("mode",mode)))]
    groups={}
    for r in exact:
        # Keep unknown statistic windows separate from other stated windows.
        group=(r["unit"],r["value"]["window"] if r["domain"]=="ranked_stat" and r["field"]=="snapshot" else "")
        groups.setdefault(group,[]).append(r)
    summaries=[]
    for group,rows in sorted(groups.items()):
        values=[]
        for r in rows:
            if r["value"] is not None and r["value"] not in values:
                values.append(r["value"])
        disputed=len(values)>1 or any(r["verification_status"]=="disputed" for r in rows)
        summaries.append({"unit":group[0],"window":group[1] or None,
            "state":"disputed" if disputed else "consistent_unverified" if values else "unknown",
            "claim_ids":sorted(r["id"] for r in rows),
            "known_upstream_families":len({r["upstream_identity"] for r in rows if r["upstream_identity"] not in {"mixed_upstream","unresolved"}})})
    status="no_exact_scope" if not exact else "disputed_reference" if any(g["state"]=="disputed" for g in summaries) else "multiple_reference_scopes" if len(summaries)>1 else "reference_only"
    return {"scope":{"entity":entity,"field":field,"patch":patch,"region":region,"mode":mode},"status":status,"records":exact,"groups":summaries,"other_scope_ids":sorted(r["id"] for r in records if r not in exact),"canonical_value":None,"runtime_activation_allowed":False}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("bundle",type=Path)
    p.add_argument("--sha256",required=True)
    for name in ("entity","field","patch","region","mode"):
        p.add_argument("--"+name,required=True)
    a=p.parse_args()
    require(a.bundle.stat().st_size<=MAX_BYTES,"bundle exceeds size limit")
    ledger,_=open_reference(a.bundle.read_bytes(),a.sha256)
    print(json.dumps(query(ledger,a.entity,a.field,a.patch,a.region,a.mode),sort_keys=True,ensure_ascii=False))
if __name__=="__main__":
    main()
