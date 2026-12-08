"""Round 07 test-only snapshot governance policy. No runtime adapter or authority grant."""
from pathlib import Path
import copy,datetime,hashlib,json,math,re,subprocess
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
BASE="b9508bc26aca9b59e023c905ce95f4c3368d5f29"
EVIDENCE="2e45e70efc96d90738ff956625d4eafd3ae13deb"
PACK="laboratory/core/"
def require(ok,msg):
    if not ok: raise ValueError(msg)
def strict_json(raw):
    def pairs(items):
        d={}
        for k,v in items:
            require(k not in d,"duplicate JSON key");d[k]=v
        return d
    def bad(s):raise ValueError("nonfinite JSON")
    return json.loads(raw,object_pairs_hook=pairs,parse_constant=bad)
def encode(obj):return (json.dumps(obj,sort_keys=True,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode()
def digest(raw):return hashlib.sha256(raw).hexdigest()
def blob(raw):return hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()
def read(p):return strict_json((ROOT/p).read_bytes())
def pinned(ref,p):return subprocess.check_output(["git","show",ref+":"+p],cwd=ROOT)
def trusted(p,ref=BASE):return strict_json(pinned(ref,p))
def draft():return strict_json((HERE/"contract.json").read_bytes())
def descriptor():
    m=trusted("core/baseline/r2_manifest.json")
    return {"schema":"rift-suite.snapshot-descriptor/1","version":1,"kind":"reference_only",
      "baseline":"R2","game":"Wild Rift","patch":"7.3g","mode":"ranked","region":"unspecified",
      "repository":"khoa412729/Rift-suite","checkout_commit":BASE,
      "historical_origin":{"repository":m["repository"],"commit":m["commit"]},
      "files":[{**f,"path":"laboratory/"+f["path"]} for f in m["files"]],
      "authority":"inherited_reference_only","rights":"unresolved_mixed_sources_no_bulk_copy",
      "raw_payload":False,"activation_allowed":False,"automatic_pin_upgrade":False,"network":False,
      "release":"BLOCKED"}
def validate_descriptor(raw,expected_digest,source_root=ROOT):
    require(type(raw) is bytes and 0<len(raw)<=65536,"descriptor size")
    require(isinstance(expected_digest,str) and re.fullmatch("[0-9a-f]{64}",expected_digest) and digest(raw)==expected_digest,"external digest mismatch")
    d=strict_json(raw)
    require(isinstance(d,dict),"descriptor shape")
    expected=descriptor()
    # All fields and versions are locked against independently selected historical baseline.
    require(type(d.get("version")) is int and encode(d)==encode(expected),"descriptor differs from pinned policy/identity")
    root=Path(source_root).resolve()
    for f in d["files"]:
        p=root/f["path"]
        require(p.resolve().is_relative_to(root) and p.is_file() and not p.is_symlink(),"missing/external original")
        require(p.stat().st_size==f["bytes"],"length mismatch")
        b=p.read_bytes()
        require(digest(b)==f["sha256"] and blob(b)==f["blob"],"source hash/blob mismatch")
        require(b==pinned(BASE,f["path"]),"source differs from selected Git baseline")
    return {"descriptor_sha256":digest(raw),"files_verified":len(d["files"]),"reference_only":True,"activation_allowed":False}
def authorize(consumer,action,target=None):
    c=draft()
    if consumer not in c["consumers"]:return False
    if action not in c["consumers"][consumer]["allowed"]:return False
    if action in ("read_reference","read_r2_in_place"):
        return [consumer,target,action] in c["dependency_edges"] or (consumer=="core" and action=="read_reference" and target=="core") or (consumer=="laboratory" and action=="read_r2_in_place" and target=="laboratory/core")
    return target==consumer
def valid_claim(r,registry,contract):
    require(isinstance(r,dict) and set(contract["required"])<=set(r),"missing required provenance")
    for k in contract["required"]:
        if k!="value":require(isinstance(r[k],str) and r[k].strip(),"empty or nontext field "+k)
    require(r["domain"] in contract["domains"] and r["evidence_kind"] in contract["evidence_kinds"] and r["verification_status"] in contract["verification_statuses"],"unknown vocabulary")
    require(r["source_id"] in registry,"unknown source")
    require(r["upstream_identity"] not in ("","unresolved","mixed_upstream"),"unresolved upstream")
    # Timestamp may be date or ISO timestamp. No guessed scope or aliasing.
    datetime.date.fromisoformat(r["retrieved_at"][:10])
    encode(r) # rejects NaN/Infinity anywhere
def scope_keys(record):
    keys={"patch","region","mode","unit"}
    if record.get("domain")=="ranked_stat" and record.get("field")=="snapshot":
        keys|={"window","rank","role","snapshot_date","champion_id"}
    return keys
def scope_value(record,k):
    return record.get("value",{}).get(k) if k in {"window","rank","role","snapshot_date","champion_id"} and isinstance(record.get("value"),dict) else record.get(k)
def admit(consumer,record,scope,ledger,registry,contract,*,test_fixture=False):
    # Only trusted ledger exact records may be considered; ledger/registry are loaded
    # from the selected baseline by caller, not taken from a submitted descriptor.
    result={"classification":"REJECTED","canonical_value":None,"runtime_activation_allowed":False,"rank_effect":"none","empirical_verified":False}
    try:
        require(authorize(consumer,"read_reference","core"),"consumer not authorized")
        valid_claim(record,registry,contract)
        require(sum(r["id"]==record["id"] for r in ledger)==1,"unknown or duplicate claim identity")
        require(any(encode(r)==encode(record) for r in ledger),"claim bytes/content not in trusted ledger")
        require(set(scope)==scope_keys(record) and all(isinstance(x,str) and x.strip() for x in scope.values()),"explicit scope required")
        if any(scope_value(record,k)!=scope[k] for k in scope):
            result["classification"]="SCOPE_MISMATCH";return result
        if test_fixture or record["evidence_kind"]=="synthetic" or record["verification_status"]=="synthetic":
            result["classification"]="TEST_ONLY";return result
        if record["verification_status"]=="disputed":
            result["classification"]="CONFLICT";return result
        if record["value"] is None or record["verification_status"]=="unknown":
            result["classification"]="UNKNOWN";return result
        peers=[r for r in ledger if r["entity_id"]==record["entity_id"] and r["field"]==record["field"] and all(scope_value(r,k)==scope[k] for k in scope)]
        if any(r["verification_status"]=="disputed" or (r["value"] is not None and encode(r["value"])!=encode(record["value"])) for r in peers):
            result["classification"]="CONFLICT";return result
        # Reference-only even for documented/reproduced labels; no canonical selection.
        result["classification"]="REFERENCE_ONLY"
        result["source_rights"]=registry[record["source_id"]].get("rights_review","unresolved")
        return result
    except (ValueError,TypeError,KeyError) as exc:
        result["reason"]=str(exc);return result
def assess_cutover(evidence):
    original=trusted("core/integration/snapshot_contract.json")
    # Evidence must be exact immutable recorded Round06 evidence, not self-attested PASS.
    accepted=encode(evidence)==encode(trusted("docs/audit/round06_execution_evidence.json",EVIDENCE))
    phases=[evidence.get("historical",{})]+evidence.get("current",[]) if isinstance(evidence,dict) else []
    expected={"historical_reproduction","baseline","projection_parity","candidate_regression","rollback"}
    technical=accepted and len(phases)==5 and {p.get("phase") for p in phases if p.get("status")=="PASS"}==expected
    return {"technical":"PASS" if technical else "UNVERIFIED","governance":original["cutover_gates"],"runtime_activation_allowed":False,"canonical_transfer_allowed":False,"release_allowed":False,"decision":"ISOLATED_TECHNICAL_ACCEPTANCE_ONLY" if technical else "HOLD"}
