"""Execute historical reproduction and modern projection in disposable git worktrees.
Never switch the canonical checkout or activate a consumer. No generated raw-data artifacts uploaded.
"""
from pathlib import Path
import hashlib,json,os,re,shutil,subprocess,sys,tempfile
ROOT=Path(__file__).resolve().parents[3]
HERE=Path(__file__).resolve().parent
BASE="b9508bc26aca9b59e023c905ce95f4c3368d5f29"
OLD="145d6fd2bbdbd1886d45054ab9a6f68c50735e2d"
OLD_BASE="395ca6787c14eb0f26b04c23a02ff5c56fdd3a5b"
PRIMARY="Rift_Laboratory_v1_1_preview.html"; COMPAT="qa/v11/legacy_compat.html"
EXPECTED_OLD={PRIMARY:"5aee0a80e6d5cbaf0baaa67113a36e35133ee2fd8abf4a0ad9e66cc712275d32",COMPAT:"d3445956c6b6fc5340a52e5b09176bd0426df60fb66607e19d3ab516dda432d5"}
EXPECTED_NEW={PRIMARY:"2c347d7a22e2440bebba6f6349834ee1d0abed37b4a5881b941472d9195a5b36",COMPAT:"8fe4b0ff420420880f2c697de47f11a019b381ebc4fdba5333e6f987611197b9"}
def run(args,cwd=ROOT,**kw):return subprocess.run(args,cwd=cwd,check=True,**kw)
def show(ref,p):return subprocess.check_output(["git","show",ref+":"+p],cwd=ROOT)
def sha(b):return hashlib.sha256(b).hexdigest()
def snapshot(lab):return {p:(lab/p).read_bytes() for p in (PRIMARY,COMPAT)}
def hashes(s):return {p:sha(b) for p,b in s.items()}
def emit(phase,**data):
    row={"phase":phase,**data}; print("R06_PHASE "+json.dumps(row,separators=(",",":")),flush=True)
    with Path("/tmp/r06-"+sys.argv[1]+"-evidence.jsonl").open("a") as f:f.write(json.dumps(row)+"\n")
def build(lab):
    run([sys.executable,"dev/build.py"],lab);return snapshot(lab)
def verify_pins(lab):
    pins=json.loads((lab/"quality/pins.json").read_text())["sha256"]
    assert len(pins)==6 and all(sha((lab/p).read_bytes())==h for p,h in pins.items())
    return pins
def identity(s):
    m=re.search(rb"const LAB_IDENTITY=Object\.freeze\((\{[^\r\n]*\})\);",s[PRIMARY]);assert m
    return json.loads(m[1])
def nimbus(s):
    m=re.search(rb"const RUNE_LAYOUT=freezeCore\((\{[^\r\n]*\})\);",s[PRIMARY]);assert m
    l=json.loads(m[1]);pos=[(tree,i+1) for tree,rows in l["rows"].items() for i,r in enumerate(rows) if "Nimbus Cloak" in r]
    return {"positions":pos,"provisional":l.get("provisional",{}).get("Nimbus Cloak")}
def historical(w):
    verify_pins(w)
    run(["node","dev/qa_core_projection.cjs"],w)
    run([sys.executable,"dev/qa_quality_gate.py"],w)
    pilot=build(w);assert hashes(pilot)==EXPECTED_OLD
    for p in ("dev/engine_part2.js","dev/build.py"):(w/p).write_bytes(show(OLD_BASE,p))
    original=build(w);assert pilot==original and hashes(original)==EXPECTED_OLD
    emit("historical_reproduction",status="PASS",pilot_commit=OLD,original_commit=OLD_BASE,projection_assertions=10,output_sha256=hashes(pilot),byte_equal=True,policy="original policy test executed")
def current(w):
    lab=w/"laboratory";pins=verify_pins(lab);original_engine=(lab/"dev/engine_part2.js").read_bytes();original_build=(lab/"dev/build.py").read_bytes()
    tracked=(lab/PRIMARY).read_bytes()
    baseline=build(lab);assert baseline==build(lab) and hashes(baseline)==EXPECTED_NEW and baseline[PRIMARY]==tracked
    emit("baseline",status="PASS",sha256=hashes(baseline),identity=identity(baseline),nimbus=nimbus(baseline),pins_verified=len(pins),reproducible=True)
    for p in ("dev/core_projection.cjs","dev/qa_core_projection.cjs"):(lab/p).write_bytes(show(OLD,p))
    legacy_overlay=Path("/tmp/r06-historical-overlay.json");legacy_overlay.write_bytes(show(OLD,"quality/core_projection.json"))
    run(["node",str(HERE/"generate.cjs"),str(lab),BASE,str(legacy_overlay)],w)
    run(["node","dev/qa_core_projection.cjs"],lab)
    # Negative controls and exact original engine Git blob checked by historical projector.
    p=lab/"dev/build.py";s=original_build.decode()
    old="engine='\\n'.join((D/name).read_text() for name in ENGINE_MODULES)"
    new="projected_part2=subprocess.check_output(['node',str(D/'core_projection.cjs')],cwd=P,text=True)\nengine='\\n'.join(projected_part2 if name=='engine_part2.js' else (D/name).read_text() for name in ENGINE_MODULES)"
    assert s.count(old)==1;s=s.replace(old,new)
    # Architecture checker must hash and parse the reconstructed source, not an invalid marker template.
    line=" subprocess.run(['node',str(D/'check_architecture.cjs'),str(t/'clean.js'),str(Q/'architecture.json'),str(D),*ENGINE_MODULES]"
    assert s.count(line)==1
    new_line=" import shutil\n assembled=t/'assembled';assembled.mkdir()\n for f in D.glob('*.js'):shutil.copyfile(f,assembled/f.name)\n (assembled/'engine_part2.js').write_text(projected_part2)\n subprocess.run(['node',str(D/'check_architecture.cjs'),str(t/'clean.js'),str(Q/'architecture.json'),str(assembled),*ENGINE_MODULES]"
    s=s.replace(line,new_line);p.write_text(s)
    projected=build(lab);assert projected==baseline and projected==build(lab)
    assert identity(projected)==identity(baseline) and nimbus(projected)==nimbus(baseline)
    assert verify_pins(lab)==pins
    emit("projection_parity",status="PASS",sha256=hashes(projected),identity=identity(projected),nimbus=nimbus(projected),byte_equal=True,reproducible=True,projection_assertions=10,architecture_input="reconstructed source mirror")
    # Use exactly the unmodified native QA entrypoint; run while projection-enabled build.py is installed.
    qa=Path("/tmp/r06-pilot-candidate.zip")
    run([sys.executable,"dev/quality_gate.py","--allow-blocked","--out",str(qa)],lab)
    report=json.loads((lab/"qa/quality/release_gate.json").read_text())
    required={"build","package","focused","consolidation","completion","manual_stress","finalization","inherited"}
    assert all(report["suites"][n]["status"]=="PASS" for n in required)
    assert report["status"]=="BLOCKED" and report["runtime_sha256"]==EXPECTED_NEW[PRIMARY]
    assert snapshot(lab)==baseline and verify_pins(lab)==pins
    emit("candidate_regression",status="PASS",release_status=report["status"],runtime_sha256=report["runtime_sha256"],suites={n:report["suites"][n]["status"] for n in sorted(required)},policy_test=report.get("policy_test",{}).get("status"),blocking_debt=report.get("blocking_debt"),external_blockers=report.get("external_blockers"))
    # Roll back the exact source changes, remove only pilot-created files, rebuild from original source.
    (lab/"dev/engine_part2.js").write_bytes(original_engine);p.write_bytes(original_build)
    for f in ("dev/core_projection.cjs","dev/qa_core_projection.cjs","quality/core_projection.json"):(lab/f).unlink()
    assert verify_pins(lab)==pins
    rolled=build(lab);assert rolled==baseline and rolled==build(lab)
    assert identity(rolled)==identity(baseline) and nimbus(rolled)==nimbus(baseline)
    run(["git","diff","--exit-code",BASE,"--","laboratory/dev","laboratory/core","laboratory/source","laboratory/quality/pins.json","core/integration"],w)
    emit("rollback",status="PASS",sha256=hashes(rolled),identity=identity(rolled),byte_equal=True,reproducible=True,restored_source=True,pins_verified=len(pins))
def main():
    mode=sys.argv[1]; assert mode in ("historical","current")
    ref=OLD if mode=="historical" else BASE
    with tempfile.TemporaryDirectory(prefix="rift-r06-") as t:
        w=Path(t)/"checkout";run(["git","worktree","add","--detach",str(w),ref])
        try:(historical if mode=="historical" else current)(w)
        finally:run(["git","worktree","remove","--force",str(w)])
if __name__=="__main__":main()
