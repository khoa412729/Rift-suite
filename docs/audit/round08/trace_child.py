"""Trace selected native calls in isolated Python process. Not a general security sandbox."""
import collections,hashlib,io,json,os,runpy,socket,sys,zipfile
from pathlib import Path
ROOT=Path(sys.argv[1]).resolve();kind=sys.argv[2];args=sys.argv[3:]
reads=set();writes=set();commands=[]
def hook(event,a):
    if event=="socket.connect" and isinstance(a[1],tuple):raise RuntimeError("network denied by audit")
    if event=="open" and isinstance(a[0],(str,bytes,os.PathLike)):
        try: path=Path(os.fsdecode(a[0])).resolve();rel=path.relative_to(ROOT).as_posix()
        except (ValueError,OSError):return
        mode=a[1] or "";flags=a[2] or 0
        if flags & (os.O_WRONLY|os.O_RDWR|os.O_CREAT|os.O_TRUNC):writes.add(rel)
        else:reads.add(rel)
    if event=="subprocess.Popen":commands.append(str(a[0]))
sys.addaudithook(hook)
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(Path(p).read_text())
if kind=="core":
    sys.path.insert(0,str(ROOT/"core"))
    from tools.build_reference import build,verify
    from tools.reference_reader import open_reference
    from tools.r2_local_reader import read_originals
    m=read(ROOT/"core/baseline/r2_manifest.json");read_originals(ROOT/"laboratory",m)
    a=build();assert a==build()
    r=verify(a);open_reference(a,sha(a))
    with zipfile.ZipFile(io.BytesIO(a)) as z:
        members=z.namelist();r["raw_r2_members"]=sum(x.endswith(("Rift_Data_Pack_7_3g_v10_4_5_R2.json","Rift_Champion_Knowledge_v10_4_5_R2.json")) for x in members)
        r["members"]=members
elif kind=="lab":
    lab=ROOT/"laboratory";sys.path.insert(0,str(lab/"dev"))
    runpy.run_path(str(lab/"dev/build.py"),run_name="__main__")
    from quality_gate import package,verify_pins
    verify_pins();package(Path(args[0]),"BLOCKED")
    with zipfile.ZipFile(args[0]) as z:
        m=json.loads(z.read("MANIFEST.json"));members=z.namelist()
        pins=read(lab/"quality/pins.json")["sha256"];raw={x for x in pins if x.startswith("core/")}
        raw_hashes={pins[x] for x in raw}
        r={"members":len(members),"member_names":members,"manifest_status":m["release_status"],"raw_r2_copies":[x for x,v in m["files"].items() if v["sha256"] in raw_hashes],"compat_excluded":"qa/v11/legacy_compat.html" not in members,"primary_sha256":sha(z.read("Rift_Laboratory_v1_1_preview.html")),"compat_sha256":sha((lab/"qa/v11/legacy_compat.html").read_bytes()),"architecture":read(lab/"qa/v11/architecture.json")["modules"]}
elif kind=="strategy":
    st=ROOT/"strategy/v1c";sys.path.insert(0,str(st));out=Path(args[0]);sys.argv=[str(st/"build.py"),str(out)]
    runpy.run_path(str(st/"build.py"),run_name="__main__");a=out.read_bytes();runpy.run_path(str(st/"build.py"),run_name="__main__");b=out.read_bytes()
    from product_boundary import check_artifact,check
    r={"sha256":sha(a),"repeat_equal":a==b,"script_blocks":check_artifact(a.decode()),"modules":check(),"tracked_equal":a==(ROOT/"strategy/Rift_Strategist_v1c_internal.html").read_bytes()}
elif kind=="yi":
    sys.path.insert(0,str(ROOT/"yi-lab"))
    from yilab.scenario import run_scenario
    from yilab.stats import inherited_stat
    a=run_scenario(read(ROOT/"yi-lab/examples/core_combo.json"));b=run_scenario(read(ROOT/"yi-lab/examples/core_combo.json"))
    r={"repeat_equal":a==b,"client_verified":a["client_verified"],"result_sha256":a["result_sha256"],"inherited_hp":inherited_stat("stat_hp",{"level":15,"unmodified":True}),"catalog_source_pins":read(ROOT/"yi-lab/data/catalog.json")["sources"]}
elif kind=="archive":
    sys.path.insert(0,str(ROOT/"migration"));from read_checkpoint import read as fixture,EXPECTED
    for key in EXPECTED:fixture(*key.split(":",1))
    r={"verified":len(EXPECTED)}
else:raise ValueError(kind)
print("R08_TRACE "+json.dumps({"result":r,"python_reads":sorted(reads),"python_writes":sorted(writes),"subprocess_executables":sorted(set(commands))},separators=(",",":")))
