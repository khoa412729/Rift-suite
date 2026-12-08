"""Checkpoint-scoped test-only remediation. No release or activation authority."""
import copy,datetime,hashlib,io,json,os,re,stat,subprocess,sys,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
BASE="b9508bc26aca9b59e023c905ce95f4c3368d5f29"
CORE_WF=".github/workflows/suite-core.yml"
PRODUCTS={"laboratory":("laboratory/Rift_Laboratory_v1_1_preview.html","2c347d7a22e2440bebba6f6349834ee1d0abed37b4a5881b941472d9195a5b36"),"strategy":("strategy/Rift_Strategist_v1c_internal.html","971519221a25b647468d95418c4ac007facd32097252c0636f9737725b1e49c6")}
def require(ok,msg):
    if not ok:raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def enc(x):return (json.dumps(x,sort_keys=True,separators=(",",":"),ensure_ascii=False,allow_nan=False)+"\n").encode()
def digest(x):return sha(enc(x))
def strict(raw):
    def pairs(xs):
        d={}
        for k,v in xs:
            require(k not in d,"duplicate key");d[k]=v
        return d
    def bad(x):raise ValueError("nonfinite JSON")
    return json.loads(raw,object_pairs_hook=pairs,parse_constant=bad)
def git(*args):return subprocess.check_output(["git",*args],cwd=ROOT)
def pinned(path):return git("show",BASE+":"+path)
def local(path):
    f=ROOT/path
    require(f.is_file() and not f.is_symlink() and f.resolve().is_relative_to(ROOT),"invalid local path")
    return f.read_bytes()
def protected():
    changes=git("diff","--name-only",BASE,"--").decode().splitlines()
    require(all(x==CORE_WF or x.startswith("docs/audit/") or x.startswith(".github/workflows/audit-") for x in changes),"protected baseline drift")
    old=pinned(CORE_WF)
    needle=b"paths: ['core/**', '.github/workflows/suite-core.yml', 'migration/migration-result.json']"
    new=b"paths: ['core/**', 'laboratory/core/**', '.github/workflows/suite-core.yml', 'migration/migration-result.json']"
    require(old.count(needle)==1 and local(CORE_WF)==old.replace(needle,new),"not exact trigger-only change")
    pins=strict(local("laboratory/quality/pins.json"))["sha256"]
    require(len(pins)==6 and all(sha(local("laboratory/"+p))==h for p,h in pins.items()),"immutable pins")
    return {"protected":"PASS","changed_original_workflow":CORE_WF,"pins_verified":len(pins),"baseline":BASE}
def path_matrix():
    patterns={}
    for module in ("core","laboratory","strategy","yi-lab"):
        text=local(".github/workflows/suite-"+module+".yml").decode()
        patterns[module]={}
        for event in ("push","pull_request"):
            section="\n".join(text.split("\n  "+event+":\n",1)[1].splitlines()[:2])
            p=re.findall(r"'([^']+)'",re.search(r"paths: \[([^\]]+)\]",section)[1])
            require(all("*" not in x or x.endswith("/**") for x in p),"unsupported pattern")
            patterns[module][event]=p
        require(patterns[module]["push"]==patterns[module]["pull_request"],"asymmetric filters: "+module)
    scenarios={"laboratory/core/Rift_Data_Pack_7_3g_v10_4_5_R2.json":["core","laboratory","yi-lab"],"laboratory/core/Rift_Champion_Knowledge_v10_4_5_R2.json":["core","laboratory","yi-lab"],"laboratory/dev/combat_stats.js":["laboratory"],"core/knowledge/research.json":["core"],"strategy/v1c/src/core_engine.js":["strategy"],"yi-lab/yilab/combat.py":["yi-lab"],"migration/read_checkpoint.py":["strategy"],"migration/strategy-checkpoints.json":["strategy"],"docs/audit/round09/README.md":[]}
    out=[]
    for path,want in scenarios.items():
        row={ev:[m for m,ps in patterns.items() if any(path.startswith(x[:-2]) if x.endswith("/**") else path==x for x in ps[ev])] for ev in ("push","pull_request")}
        require(row["push"]==want==row["pull_request"],"path matrix mismatch "+path)
        out.append({"path":path,**row})
    return {"cases":out,"all_four_symmetric":True}
def manifest(product):
    require(product in PRODUCTS,"unsupported product")
    p,h=PRODUCTS[product];raw=local(p)
    require(sha(raw)==h and raw==pinned(p),"artifact pin mismatch")
    return {"schema":"rift-suite.runtime-package-test/1","product":product,"baseline":BASE,"kind":"INTERNAL_TEST_ONLY","source_rights":"BLOCKED","release":"BLOCKED","distribution_allowed":False,"runtime_activation_allowed":False,"payload":{"name":Path(p).name,"bytes":len(raw),"sha256":h}}
def fixture_zip(product):
    m=manifest(product);f=m["payload"]["name"];p=PRODUCTS[product][0]
    return zip_bytes([(f,local(p)),("manifest.json",enc(m))])
def zip_bytes(entries):
    stream=io.BytesIO()
    with zipfile.ZipFile(stream,"w",compression=zipfile.ZIP_STORED) as z:
        for name,raw in entries:
            i=zipfile.ZipInfo(name,(1980,1,1,0,0,0));i.create_system=3;i.external_attr=0o100644<<16
            z.writestr(i,raw)
    return stream.getvalue()
def verify_zip(raw,product):
    m=manifest(product);f=m["payload"]["name"]
    require(type(raw) is bytes and len(raw)<2000000,"archive bounds")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        infos=z.infolist();names=[i.filename for i in infos]
        require(len(names)==len(set(names)) and set(names)=={f,"manifest.json"},"archive allowlist")
        require(all(not i.is_dir() and stat.S_IFMT(i.external_attr>>16)==stat.S_IFREG and not i.flag_bits&1 for i in infos),"nonregular/encrypted member")
        require(z.getinfo(f).file_size==m["payload"]["bytes"] and z.getinfo("manifest.json").file_size<=4096,"member size")
        require(z.testzip() is None,"CRC mismatch")
        require(z.read("manifest.json")==enc(m),"manifest mismatch")
        require(z.read(f)==pinned(PRODUCTS[product][0]) and sha(z.read(f))==m["payload"]["sha256"],"payload mismatch")
    return {"product":product,"members":2,"payload_sha256":m["payload"]["sha256"],"archive_sha256":sha(raw),"release":"BLOCKED","distribution_allowed":False}
sys.path.insert(0,str(ROOT/"yi-lab"))
from yilab.calibration import compare
from yilab.client_review import digest as native_digest
from yilab.scenario import run_scenario
PROTOCOL=strict(pinned("yi-lab/quality/client_protocol.json"))
def engine_identity():
    # Exact tracked engine/data tree AND byte comparison; untracked executable Python files rejected.
    paths=git("ls-tree","-r","--name-only",BASE,"yi-lab","laboratory/core").decode().splitlines()
    for path in paths:require(local(path)==pinned(path),"engine or upstream bytes changed: "+path)
    expected=set(paths)
    for f in (ROOT/"yi-lab").rglob("*.py"):
        require(f.relative_to(ROOT).as_posix() in expected,"untracked Python source")
    return {"commit":BASE,"yi_tree":git("rev-parse",BASE+":yi-lab").decode().strip(),"r2_tree":git("rev-parse",BASE+":laboratory/core").decode().strip()}
def preplan(plan,region):
    # Registration binds intended metric, setup, conditions, scenario and tolerance,
    # not measurements which must be collected afterwards.
    return {"schema":1,"region":region,"comparisons":[{k:v for k,v in x.items() if k not in ("observations","result_sha256")} for x in plan["comparisons"]],"scope":{k:plan[k] for k in ("game","patch","mode")}}
def verify_calibration(bundle,reviews,plan,registration,actors,envelope,expected_digest,root):
    """Trusted fixture digest is supplied out of band. No real identity authentication."""
    require(digest(envelope)==expected_digest,"trusted envelope digest mismatch")
    require(envelope=={"kind":"SYNTHETIC_TEST_ONLY","engine":engine_identity(),"protocol_sha256":digest(PROTOCOL),"bundle_sha256":digest(bundle),"reviews_sha256":digest(reviews),"plan_sha256":digest(plan),"registration_sha256":digest(registration),"actors_sha256":digest(actors),"activation_allowed":False},"envelope content mismatch")
    require(registration["kind"]=="TEST_ONLY_PREDECLARED" and registration["plan"]==preplan(plan,registration["region"]),"predeclared plan mismatch")
    require(registration["region"] not in ("","unspecified","unknown"),"explicit capture region")
    approved=datetime.date.fromisoformat(registration["approved_on"])
    require(set(actors)=={"collector","reviewer","approver"},"role roster")
    principals=[actors[k]["principal"] for k in actors]
    require(len(set(principals))==3 and all(isinstance(x,str) and x.strip() for x in principals),"independent principals")
    require(all(actors[k]["role"]==k for k in actors),"actor role mismatch")
    require(registration["approver"]==actors["approver"]["principal"],"approver binding")
    require(bundle["region"]==reviews["region"]==plan["region"]==registration["region"],"region mismatch")
    for row in bundle["observations"]:
        require(row["collector"]==actors["collector"]["principal"] and row["region"]==registration["region"],"collector/region mismatch")
        require(approved<datetime.date.fromisoformat(row["recorded_at"][:10]),"registration must predate capture day in fixture")
        require(row["attachment"].endswith(".txt") and row["setup"].startswith("synthetic"),"fixture-only capture")
        f=Path(root)/row["attachment"]
        require(f.resolve().is_relative_to(Path(root).resolve()) and not f.is_symlink() and f.is_file(),"invalid fixture attachment")
        require(f.read_bytes().startswith(b"SYNTHETIC R09 "),"fixture only")
    for entry in reviews["reviews"]:
        require(entry["reviewer"]==actors["reviewer"]["principal"],"reviewer principal mismatch")
    native=copy.deepcopy(plan)
    for x in native["comparisons"]:
        require(x["engine_commit"]==BASE,"engine commit mismatch")
        subset=[o for o in bundle["observations"] if o["id"] in x["observations"]]
        require(subset and all(o["setup"]==x["setup"] for o in subset),"setup mismatch")
        x.pop("setup")
    result=compare(bundle,PROTOCOL,reviews,root,native)
    require(result["client_verified"]==0 and not result["release_certified"],"native promotion")
    return {"status":"TEST_ONLY_DIAGNOSTIC","comparisons":[x["status"] for x in result["comparisons"]],"client_verified":0,"release_certified":False,"activation_allowed":False}
