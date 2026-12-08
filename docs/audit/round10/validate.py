"""Read-only Round 10 closure inventory verification, not a native release gate."""
from pathlib import Path
from collections import Counter
import hashlib,json,subprocess
ROOT=Path(__file__).resolve().parents[3];HERE=Path(__file__).resolve().parent
BASE="1d342e99f25e4830593c9b24474059a9236a4c95"
def git(*a):return subprocess.check_output(["git",*a],cwd=ROOT)
def read(p):return json.loads((ROOT/p).read_text())
def require(ok,msg):
    if not ok:raise ValueError(msg)
def main():
    r=read("docs/audit/round10/register.json");road=read("docs/audit/round10/roadmap.json")
    require(r["baseline"]==road["baseline"]==BASE,"baseline")
    changes=git("diff","--name-only",BASE,"--").decode().splitlines()
    require(all(p.startswith("docs/audit/round10/") or p=="docs/audit/FOUNDATION_ROUND_10.md" or p==".github/workflows/audit-round10.yml" for p in changes),"protected diff")
    original=git("ls-tree","-r",BASE).decode().splitlines()
    current=git("ls-tree","-r","HEAD").decode().splitlines()
    entries=dict((x.split("\t",1)[1],x.split("\t",1)[0]) for x in current)
    require(all(entries.get(x.split("\t",1)[1])==x.split("\t",1)[0] for x in original),"baseline blobs changed")
    pins=read("laboratory/quality/pins.json")["sha256"]
    require(len(pins)==6 and all(hashlib.sha256((ROOT/"laboratory"/p).read_bytes()).hexdigest()==h for p,h in pins.items()),"pins")
    tasks={x["id"]:x for x in road["tasks"]}
    require(len(tasks)==len(road["tasks"]),"duplicate task")
    def visit(id,seen):
        require(id in tasks and id not in seen,"missing dependency or cycle "+id)
        for d in tasks[id]["depends_on"]:visit(d,seen|{id})
    for id in tasks:visit(id,set())
    counts={}
    for reg in r["registries"]:
        require(git("rev-parse",BASE+":"+reg["path"]).decode().strip()==reg["blob"],"registry blob")
        src=read(reg["path"])[reg["key"]]
        require([(x["id"],x[reg["status_key"]]) for x in src]==[(x["id"],x["status"]) for x in reg["rows"]],"registry row drift")
        require(dict(Counter(x["status"] for x in reg["rows"]))==reg["counts"],"counts")
        for row in reg["rows"]:
            if row["status"] in ("blocked","in_progress","open","OPEN","BLOCKED","PARTIAL"):
                require(row["roadmap"] in tasks,"unmapped open item "+row["id"])
        counts[reg["module"]]=len(src)
    require(sum(counts.values())==78,"registry count")
    require([x["id"] for x in r["findings"]]==["FA-%02d"%i for i in range(1,14)],"FA coverage")
    require(all(x["roadmap"] and all(t in tasks for t in x["roadmap"]) for x in r["findings"]),"finding mapping")
    gates=read("core/integration/snapshot_contract.json")["cutover_gates"]
    require(gates["source_rights"]=="BLOCKED" and gates["canonical_source_transfer"]=="NOT_COMPLETED" and gates["consumer_runtime_approval"]=="PENDING" and gates["official_release"]=="BLOCKED","authority gates")
    require(gates["full_lab_quality"]=="PENDING" and gates["rollback_test"]=="NOT_RUN","historical gate distinction")
    for name,key in [("client_observations","observations"),("client_reviews","reviews"),("calibration_plans","comparisons")]:
        require(read("yi-lab/quality/"+name+".json")[key]==[],"client ledger changed")
    req=read("laboratory/quality/requirements.json")["requirements"];require(dict(Counter(x["max_status"] for x in req))=={"PASS":4,"PARTIAL":6},"requirement ceilings")
    claims=read("strategy/v1c/research/claims.json")["claims"];require(dict(Counter(x["level"] for x in claims))=={"E1":17,"E3":262},"claim counts")
    require(len(read("yi-lab/quality/acceptance_matrix.json")["cases"])==39,"measurement subcases")
    require(len(read("yi-lab/quality/client_protocol.json")["measurements"])==11,"measurement groups")
    out={"baseline":BASE,"tested_commit":git("rev-parse","HEAD").decode().strip(),"baseline_tree_entries_unchanged":len(original),"pins":len(pins),"registries":counts,"fa":len(r["findings"]),"roadmap_tasks":len(tasks),"acyclic":True,"status":"PASS","release":"BLOCKED","canonical_transfer":"NOT_COMPLETED","runtime_activation":"PENDING","scope":"inventory consistency only"}
    print("R10_CLOSURE "+json.dumps(out,separators=(",",":")))
if __name__=="__main__":main()
