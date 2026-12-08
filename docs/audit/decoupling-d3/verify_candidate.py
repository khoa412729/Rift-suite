"""D3 candidate integration verification. Preserve historical gates, no activation.
Only the exact rehearsed five product files may differ from the protected baseline.
Run native QA on a disposable checkout and emit metadata only.
"""
import hashlib,json,subprocess,sys,tempfile,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
BASE="6f613fe2d074fe2b5a9391d58fd5acefa55d5038"
AUDIT="227043d5bd832f1075d7b6b9ec7f43bb35540f64"
CANDIDATE="0e9479bc82556940fdb06cad4161ada9ea0a4c90"
EXPECTED={"Rift_Laboratory_v1_1_preview.html":"b9ece3beb16cb0a9678ed3e8eefcfc3ab396e3313f778ee59836c1a581bb3f2c","qa/v11/legacy_compat.html":"0133eb92626b6f5828c4607b30f504417a9974440b0e590576585b2f4fc6a249"}
CHANGES={"laboratory/dev/combat_stats.js","laboratory/dev/combat_execution.js","laboratory/dev/combat_damage.js","laboratory/dev/combat_defense.js","laboratory/Rift_Laboratory_v1_1_preview.html"}
def git(*a,cwd=ROOT):return subprocess.check_output(["git",*a],cwd=cwd)
def need(x,m):
    if not x:raise AssertionError(m)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run(a,cwd):subprocess.run(a,cwd=cwd,check=True)
def tree(ref):return dict((p.split(b"\t",1)[1].decode(),p.split(b"\t",1)[0]) for p in git("ls-tree","-r",ref).splitlines())
def main():
    head=git("rev-parse","HEAD").decode().strip()
    base,old,cur,accepted=map(tree,(BASE,AUDIT,head,CANDIDATE))
    need(len(base)==622 and {p for p in base if base[p]!=cur.get(p)}==CHANGES,"protected baseline scope")
    need({p for p in old if old[p]!=cur.get(p)}==CHANGES,"audit history drift")
    need(all(cur[p]==accepted[p] for p in CHANGES),"candidate blobs drift")
    need(not git("status","--porcelain","--untracked-files=no"),"dirty checkout")
    with tempfile.TemporaryDirectory(prefix="d3-integration-") as t:
        w=Path(t)/"checkout";run(["git","worktree","add","--detach",str(w),head],ROOT)
        try:
            lab=w/"laboratory";tracked=(lab/"Rift_Laboratory_v1_1_preview.html").read_bytes()
            pins=json.loads((lab/"quality/pins.json").read_text())["sha256"]
            def verify_pins():need(len(pins)==6 and all(sha(lab/p)==v for p,v in pins.items()),"pins")
            verify_pins()
            need(sha(lab/"Rift_Laboratory_v1_1_preview.html")==EXPECTED["Rift_Laboratory_v1_1_preview.html"],"committed HTML")
            for i in range(2):
                run([sys.executable,"dev/build.py"],lab)
                need(all(sha(lab/p)==h for p,h in EXPECTED.items()),"build drift")
                need((lab/"Rift_Laboratory_v1_1_preview.html").read_bytes()==tracked,"generated primary differs")
            print("D3_INTEGRATION_BUILD PASS",flush=True)
            # Reuse unchanged native gate, preserve policy and all blockers.
            run([sys.executable,"dev/quality_gate.py","--allow-blocked","--out",str(Path(t)/"candidate.zip")],lab)
            gate=json.loads((lab/"qa/quality/release_gate.json").read_text())
            required={"build","package","focused","consolidation","completion","manual_stress","finalization","inherited"}
            need(all(gate["suites"][s]["status"]=="PASS" for s in required),"native suite")
            need(gate["status"]=="BLOCKED" and gate["policy_test"]["status"]=="PASS","release policy")
            need(gate["blocking_debt"]==["TD-10","TD-14","TD-15","TD-25"] and gate["external_blockers"]==["EXT-ASSETS","EXT-RUNES","EXT-NATIVE","EXT-CLIENT"],"blocker drift")
            need(all(sha(lab/p)==h for p,h in EXPECTED.items()),"QA artifact drift")
            verify_pins()
            run([sys.executable,"docs/audit/harness/run.py",str(Path(t)/"vectors.json")],w)
            run([sys.executable,"docs/audit/harness/round04_run.py"],w)
            a=json.loads((Path(t)/"vectors.json").read_text())["counts"]
            b=json.loads(Path("/tmp/round04-vectors.json").read_text())["counts"]
            need(a=={"PASS":20,"EXPECTED_DIFFERENCE":4,"DIAGNOSTIC":4,"UNSUPPORTED":1} and b=={"PASS":10,"EXPECTED_DIFFERENCE":2,"DIAGNOSTIC":2},"vector disposition")
            summary={"tested_commit":head,"candidate_source_commit":CANDIDATE,"baseline":BASE,"changed_paths":sorted(CHANGES),"protected_baseline_blobs":617,"pins":6,"sha256":EXPECTED,"rebuild_parity":True,"native_suites":{n:gate["suites"][n]["status"] for n in sorted(required)},"compatibility_counts":[a,b],"policy":gate["policy_test"]["status"],"blocking_debt":gate["blocking_debt"],"external_blockers":gate["external_blockers"],"release":"BLOCKED","activation_allowed":False}
        finally:
            run(["git","worktree","remove","--force",str(w)],ROOT)
            Path("/tmp/round04-vectors.json").unlink(missing_ok=True)
    need(not w.exists() and not git("status","--porcelain","--untracked-files=no"),"cleanup")
    summary["worktree_removed"]=True
    out=Path("/tmp/d3-integration-metadata");out.mkdir(exist_ok=True)
    (out/"summary.json").write_text(json.dumps(summary,indent=2)+"\n")
    print("D3_INTEGRATION "+json.dumps(summary,separators=(",",":")),flush=True)
if __name__=="__main__":main()
