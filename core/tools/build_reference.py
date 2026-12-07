"""Deterministic, reference-only internal bundle; not a release."""
import argparse
import hashlib
import io
import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FILES = (
    "baseline/r2_manifest.json","baseline/r2_coverage.json","baseline/r2_deep_audit.json",
    "sources/registry.json","sources/rights_review.json","sources/use_policy.json",
    "knowledge/contract.json","knowledge/fields.json","knowledge/research.json",
    "patches/lineage.json","patches/reported_changes.json","knowledge/comparison_audit.json","knowledge/research_summary.json","docs/EVIDENCE_GUIDE.md","integration/consumer_contract.json","knowledge/quality_audit.json","evidence/verification_queue.json","patches/publications.json","patches/history_audit.json","knowledge/field_presence.json","baseline/owner_authorization.json","baseline/r2_structural_audit.json","integration/snapshot_contract.json",
)
MANIFEST = "bundle-manifest.json"

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def digest(raw):
    return hashlib.sha256(raw).hexdigest()

def encode(data):
    return (json.dumps(data,sort_keys=True,ensure_ascii=False,indent=2)+"\n").encode("utf-8")

def build(root=ROOT):
    payload={name:(root/name).read_bytes() for name in FILES}
    manifest={"schema":1,"kind":"internal_reference_only","release":"BLOCKED","client_verification":"NOT_PERFORMED","files":{name:{"bytes":len(raw),"sha256":digest(raw)} for name,raw in payload.items()}}
    payload[MANIFEST]=encode(manifest)
    output=io.BytesIO()
    with zipfile.ZipFile(output,"w",compression=zipfile.ZIP_STORED) as archive:
        for name,raw in sorted(payload.items()):
            info=zipfile.ZipInfo(name,date_time=(1980,1,1,0,0,0))
            info.create_system=3
            info.external_attr=0o100644 << 16
            archive.writestr(info,raw)
    return output.getvalue()

def verify(raw):
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        names=archive.namelist()
        require(len(names)==len(set(names)) and set(names)==set(FILES)|{MANIFEST},"unexpected bundle contents")
        require(archive.testzip() is None,"CRC mismatch")
        manifest=json.loads(archive.read(MANIFEST))
        require(manifest["schema"]==1 and manifest["kind"]=="internal_reference_only" and manifest["release"]=="BLOCKED" and manifest["client_verification"]=="NOT_PERFORMED","unsafe bundle status")
        require(set(manifest["files"])==set(FILES),"manifest file mismatch")
        for name in FILES:
            data=archive.read(name)
            require(manifest["files"][name]=={"bytes":len(data),"sha256":digest(data)},"file integrity mismatch")
    return {"bundle":"PASS","release":"BLOCKED","files":len(FILES),"sha256":digest(raw)}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--out",type=Path,required=True)
    args=parser.parse_args()
    raw=build()
    require(raw==build(),"non-deterministic build")
    result=verify(raw)
    args.out.parent.mkdir(parents=True,exist_ok=True)
    args.out.write_bytes(raw)
    print(json.dumps(result,sort_keys=True))

if __name__=="__main__":
    main()
