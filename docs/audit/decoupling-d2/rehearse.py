"""D2: fresh, exact R06 projection rehearsal on current protected main.
Reuse the reviewed R06 implementation; all modifications remain in a disposable
worktree. Publish only metadata, never a generated pack, overlay, or ZIP.
"""
from pathlib import Path
import hashlib,importlib.util,json,subprocess,sys,tempfile
ROOT=Path(__file__).resolve().parents[3]
BASE="6f613fe2d074fe2b5a9391d58fd5acefa55d5038"
D1="ab5b21ec4387f8a848db3629a80a67e64c406b88"
R06="145d6fd2bbdbd1886d45054ab9a6f68c50735e2d"
ENGINE="79c21100d444c2a2a3d5e26e5dec128f65abfd33"
OUT=Path("/tmp/d2-metadata")
def git(*args,cwd=ROOT):
    return subprocess.check_output(["git",*args],cwd=cwd)
def need(ok,msg):
    if not ok:raise AssertionError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def tree(ref):
    return {p.split(b"\t",1)[1]:p.split(b"\t",1)[0] for p in git("ls-tree","-r",ref).splitlines()}
def main():
    OUT.mkdir(exist_ok=True)
    head=git("rev-parse","HEAD").decode().strip()
    original=tree(BASE);current=tree(head);d1=tree(D1)
    need(len(original)==622 and all(current.get(k)==v for k,v in original.items()),"protected main blob drift")
    need(all(current.get(k)==v for k,v in d1.items()),"D1 checkpoint drift")
    need(git("rev-parse",BASE+":laboratory/dev/engine_part2.js").decode().strip()==ENGINE,"engine blob drift")
    git("merge-base","--is-ancestor",D1,head)
    git("cat-file","-e",R06+"^{commit}")
    policy=json.loads((ROOT/"docs/audit/decoupling/ownership_policy.json").read_text())
    need([x["id"] for x in policy["migration"]]==["D0","D1","D2","D3","D4","D5"],"migration policy drift")
    evidence=json.loads((ROOT/"docs/audit/DECOUPLING_D1_SLICE_05_EVIDENCE.json").read_text())
    need(evidence["summary"]["extraction_approved"]==0 and evidence["summary"]["d1_disposition"]=="BOUNDED_REVIEW_REGISTER_COMPLETE_EXTRACTION_NOT_ACCEPTED","D1 scope")
    need(all(j["conclusion"]=="success" for j in evidence["jobs"]),"D1 evidence")
    prior=json.loads((ROOT/"docs/audit/round06_execution_evidence.json").read_text())
    path=ROOT/"docs/audit/round06/recover.py"
    spec=importlib.util.spec_from_file_location("r06",path);r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)
    need(r.OLD==R06,"historical projector ref drift")
    r.BASE=BASE
    # Capture only the R06 phase metadata. The original implementation and
    # generated candidate files are not changed or exported by this wrapper.
    phases=[]
    def emit(phase,**data):
        row={"phase":phase,**data};phases.append(row)
        print("D2_PHASE "+json.dumps(row,separators=(",",":")),flush=True)
    r.emit=emit
    tracked_before=git("status","--porcelain","--untracked-files=no")
    need(not tracked_before,"dirty canonical checkout")
    worktree_removed=False
    with tempfile.TemporaryDirectory(prefix="rift-d2-") as t:
        w=Path(t)/"checkout"
        r.run(["git","worktree","add","--detach",str(w),BASE])
        try:
            need(git("rev-parse","HEAD",cwd=w).decode().strip()==BASE,"wrong rehearsal ref")
            r.current(w)
            lab=w/"laboratory"
            need(git("hash-object","dev/engine_part2.js",cwd=lab).decode().strip()==ENGINE,"restored source blob")
            need(git("diff","--exit-code",BASE,"--","laboratory/dev","laboratory/core","laboratory/source","laboratory/quality/pins.json","core/integration",cwd=w)==b"","protected worktree diff")
            need(not any((lab/p).exists() for p in ("dev/core_projection.cjs","dev/qa_core_projection.cjs","quality/core_projection.json")),"pilot file remains")
        finally:
            r.run(["git","worktree","remove","--force",str(w)])
            # R06 helper uses these runner-local paths; do not retain or upload.
            for p in ("/tmp/r06-historical-overlay.json","/tmp/r06-pilot-candidate.zip","/tmp/r06-pilot-candidate.provisional.zip"):
                Path(p).unlink(missing_ok=True)
        worktree_removed=not w.exists()
    need(worktree_removed,"worktree removal")
    need(git("status","--porcelain","--untracked-files=no")==tracked_before,"canonical checkout drift")
    need([x["phase"] for x in phases]==["baseline","projection_parity","candidate_regression","rollback"],"missing phase")
    need(all(x["status"]=="PASS" for x in phases),"phase status")
    baseline,projection,qa,rollback=phases
    for x in (baseline,projection,rollback):
        need(x["sha256"]==prior["current"][0]["sha256"] and x["identity"]==prior["current"][0]["identity"],"expected historical output identity")
    need(qa["policy_test"]=="PASS" and qa["release_status"]=="BLOCKED","policy/release status")
    need(qa["blocking_debt"]==prior["current"][2]["blocking_debt"] and qa["external_blockers"]==prior["current"][2]["external_blockers"],"release blockers drift")
    need(projection["nimbus"]==baseline["nimbus"],"provisional layout drift")
    need(baseline["nimbus"]["positions"]==[("Sorcery",3)] and baseline["nimbus"]["provisional"]["status"]=="USER_REPORTED","Nimbus provisional scope")
    report={"schema":1,"tested_commit":head,"rehearsal_base":BASE,"d1_checkpoint":D1,
      "original_engine_blob":ENGINE,"protected_blobs":len(original),"protected_d1_blobs":len(d1),
      "phases":phases,"worktree_removed":worktree_removed,"runner_local_pilot_files_removed":True,
      "source_reconstruction":"EXACT_R06_CONTRACT","semantic_extraction":"NOT_ACCEPTED",
      "canonical_transfer":"NOT_COMPLETED","source_rights":"BLOCKED","activation_allowed":False,
      "release":"BLOCKED","d2_disposition":"BYTE_IDENTICAL_REHEARSAL_ACCEPTED_ONLY"}
    (OUT/"summary.json").write_text(json.dumps(report,indent=2)+"\n")
    print("D2_SUMMARY "+json.dumps(report,separators=(",",":")),flush=True)
if __name__=="__main__":main()
