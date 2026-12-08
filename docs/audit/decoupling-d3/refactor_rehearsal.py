"""D3 Slice 02: isolated refactor rehearsal, exact output comparison and rollback.
No product changes on the development branch; candidate remains runner-local.
"""
import json,hashlib,subprocess,sys,tempfile,re,collections,os
from pathlib import Path
from playwright.sync_api import sync_playwright
from native_phase import PROBE,FILES,BASE,LAB,ROOT,OUT,need,sha,git
D3="bbd432e53aa3ee3cf803fc2fbc57605fde9e0346"
def run(args,cwd=ROOT,**kw):return subprocess.run(args,cwd=cwd,check=True,**kw)
def tree(ref):return set(git("ls-tree","-r",ref).splitlines())
def emit(phase,**kw):print("D3_REFACTOR_PHASE "+json.dumps({"phase":phase,**kw},separators=(",",":")),flush=True)
def build(lab):
    run([sys.executable,"dev/build.py"],lab)
    return {n:(lab/n).read_bytes() for n in FILES}
def identity(blob):
    m=re.search(rb"const LAB_IDENTITY=Object.freeze\((\{[^\r\n]*\})\);",blob)
    need(m is not None,"identity marker");return json.loads(m[1])
def hashes(s):return {n:hashlib.sha256(b).hexdigest() for n,b in s.items()}
# Exact lexical preconditions guard scope. Do not alter special adapters,
# Sundered Sky, legacy static valuation, or Yi Lab policy.
def refactor(lab):
    edits={
      "combat_stats.js":[("const stat6=(s,k)=>Number.isFinite(s[k])?s[k]:0;",
       "const stat6=(s,k)=>Number.isFinite(s[k])?s[k]:0;\n// Live generic expected crit; distinct from static and champion-specific policy.\nfunction genericLiveCritFactor(crit,hasInfinityEdge){return 1+Math.min(100,crit)/100*(hasInfinityEdge?1.3:1);}\n// Shared packet resistance dispatch; non-physical/magic remains unmitigated.\nfunction packetResistanceFactor(kind,armor,mr){return kind==='physical'?dmgFactor6(armor):kind==='magic'?dmgFactor6(mr):1;}",1)],
      "combat_execution.js":[("1+Math.min(100,s.crit)/100*(has('Infinity Edge')?1.3:1)","genericLiveCritFactor(s.crit,has('Infinity Edge'))",4)],
      "combat_damage.js":[("kind==='physical'?dmgFactor6(ar):kind==='magic'?dmgFactor6(mr):1","packetResistanceFactor(kind,ar,mr)",1)],
      "combat_defense.js":[("kind==='physical'?dmgFactor6(effective.armor):kind==='magic'?dmgFactor6(effective.mr):1","packetResistanceFactor(kind,effective.armor,effective.mr)",1)]}
    saved={}
    for name,ops in edits.items():
        f=lab/"dev"/name;raw=f.read_bytes();saved[name]=raw;s=raw.decode()
        for old,new,count in ops:
            need(s.count(old)==count,"lexical scope "+name);s=s.replace(old,new)
        f.write_bytes(s.encode())
    return saved
# Full result JSON comparison, including actual event IDs, packet/defense
# provenance, traces, scenario state and negative/positive resistance.
MATRIX=r"""()=> {
 const out=[],ck=(x,m)=>{if(!x)throw Error(m)};
 const names=['Lux','Master Yi','Lucian','Jhin','Graves','Yasuo'];
 for(const n of names)for(const items of [[],['Infinity Edge'],['Phantom Dancer'],['Black Cleaver']])for(const ar of [-100,0,100])for(const def of [false,true]){
   const target={hp:100000,armor:ar,mr:ar},snap=labInventoryR3(n,items,15,target,100000);
   const opts={level:15,seconds:4,uptime:100,castInterval:1,spellMagic:100,allowTemplate:true,itemOverlay:true,advancedOverlay:true,manualAttacks:[0,2,4],traceEvents:true};
   if(def)opts.defense={events:[{t:0,kind:'shield',amount:30,arg:'1'},{t:1,kind:'physical',amount:100},{t:2,kind:'magic',amount:100},{t:3,kind:'true',amount:100}]};
   const r=mechanism1044(snap,target,[],opts);
   if(r.status==='partial')ck(ResearchAPI.auditLedger({result:r}).status==='RECORDED','ledger '+n);
   out.push({n,items,ar,def,result:r});
 }
 // Explicit champion paths for generic Double Strike and Lucian second hit
 // are tested by native inherited/finalization suites; avoid inventing
 // unsupported champion-mode configs in this broad differential matrix.
 return out;
}"""
def browser_capture(browser,lab):
    out={}
    for n in FILES:
        ctx=browser.new_context(offline=True,service_workers="block");p=ctx.new_page();err=[];net=[]
        p.on("pageerror",lambda e:err.append(str(e)))
        p.on("request",lambda r:net.append(1) if r.url.startswith(("http:","https:","ws:","wss:")) else None)
        p.goto((lab/n).as_uri(),wait_until="load")
        native=p.evaluate(PROBE);matrix=p.evaluate(MATRIX)
        need(not err and not net,"offline error/network")
        out[n]={"native":native,"matrix":matrix};ctx.close()
    need(out[next(iter(FILES))]==out[list(FILES)[1]],"artifact scenario parity")
    return out
def compatibility(w):
    run([sys.executable,"docs/audit/harness/run.py","/tmp/d3-compat-results.json"],w)
    run([sys.executable,"docs/audit/harness/round04_run.py"],w)
    a=json.loads(Path("/tmp/d3-compat-results.json").read_text());b=json.loads(Path("/tmp/round04-vectors.json").read_text())
    need(a["counts"]=={"PASS":20,"EXPECTED_DIFFERENCE":4,"DIAGNOSTIC":4,"UNSUPPORTED":1},"historical counts")
    need(b["counts"]=={"PASS":10,"EXPECTED_DIFFERENCE":2,"DIAGNOSTIC":2},"round04 counts")
    return [a["results"],b["results"]]
def main():
    head=git("rev-parse","HEAD").decode().strip()
    need(len(tree(BASE))==622 and tree(BASE)<=tree(head) and tree(D3)<=tree(head),"protected branch")
    need(not git("status","--porcelain","--untracked-files=no"),"dirty checkout")
    with tempfile.TemporaryDirectory(prefix="rift-d3-refactor-") as t:
        w=Path(t)/"checkout";run(["git","worktree","add","--detach",str(w),BASE])
        try:
            lab=w/"laboratory";pins=json.loads((lab/"quality/pins.json").read_text())["sha256"]
            def verify_pins():need(len(pins)==6 and all(sha(lab/p)==h for p,h in pins.items()),"pins")
            verify_pins()
            baseline=build(lab);need(hashes(baseline)==FILES and build(lab)==baseline,"baseline reproducibility")
            with sync_playwright() as pw:
                browser=pw.chromium.launch(args=["--no-sandbox"])
                original=browser_capture(browser,lab);before_vectors=compatibility(w)
                emit("baseline",status="PASS",sha256=hashes(baseline),matrix_cases=len(original[next(iter(FILES))]["matrix"]))
                saved=refactor(lab)
                candidate=build(lab);need(candidate==build(lab) and candidate!=baseline,"candidate reproducibility/change")
                old,new=identity(baseline[next(iter(FILES))]),identity(candidate[next(iter(FILES))])
                need(old["engineSHA256"]!=new["engineSHA256"] and all(old[k]==new[k] for k in old if k!="engineSHA256"),"identity scope")
                after=browser_capture(browser,lab);need(original==after,"native output drift")
                browser.close()
            vectors=compatibility(w);need(vectors==before_vectors,"compatibility vector drift")
            verify_pins()
            emit("candidate_parity",status="PASS",sha256=hashes(candidate),identity_before=old,identity_after=new,matrix_cases=len(original[next(iter(FILES))]["matrix"]),native_fixtures=4,compatibility_vectors=43,changed_modules=sorted(saved))
            run([sys.executable,"dev/quality_gate.py","--allow-blocked","--out",str(Path(t)/"candidate.zip")],lab)
            gate=json.loads((lab/"qa/quality/release_gate.json").read_text())
            required={"build","package","focused","consolidation","completion","manual_stress","finalization","inherited"}
            need(all(gate["suites"][s]["status"]=="PASS" for s in required) and gate["status"]=="BLOCKED" and gate["policy_test"]["status"]=="PASS","native gate")
            need(gate["blocking_debt"]==["TD-10","TD-14","TD-15","TD-25"] and gate["external_blockers"]==["EXT-ASSETS","EXT-RUNES","EXT-NATIVE","EXT-CLIENT"],"blockers")
            need(gate["runtime_sha256"]==hashes(candidate)[next(iter(FILES))],"QA runtime identity")
            need({n:(lab/n).read_bytes() for n in FILES}==candidate,"QA altered candidate")
            emit("native_gate",status="PASS",suites={s:gate["suites"][s]["status"] for s in sorted(required)},release_status=gate["status"],policy=gate["policy_test"]["status"],blocking_debt=gate["blocking_debt"],external_blockers=gate["external_blockers"])
            for n,data in saved.items():(lab/"dev"/n).write_bytes(data)
            rolled=build(lab);need(rolled==baseline and build(lab)==rolled,"rollback byte parity")
            verify_pins()
            run(["git","diff","--exit-code",BASE,"--","laboratory/dev","laboratory/core","laboratory/source","laboratory/quality/pins.json","core/integration"],w)
            emit("rollback",status="PASS",sha256=hashes(rolled),pins=6)
        finally:
            run(["git","worktree","remove","--force",str(w)])
            for p in ("/tmp/d3-compat-results.json","/tmp/round04-vectors.json"):Path(p).unlink(missing_ok=True)
    need(not git("status","--porcelain","--untracked-files=no"),"canonical diff")
    summary={"tested_commit":head,"baseline":BASE,"candidate_sha256":hashes(candidate),"baseline_sha256":hashes(baseline),"matrix_cases_per_artifact":len(original[next(iter(FILES))]["matrix"]),"artifacts":2,"native_fixtures":4,"vectors":43,"native_suites":8,"changed_modules":sorted(saved),"source_changes_persisted":False,"worktree_removed":not w.exists(),"release":"BLOCKED","activation_allowed":False,"acceptance":"ISOLATED_REFACTOR_REHEARSAL_ONLY"}
    (OUT/"refactor_summary.json").write_text(json.dumps(summary,indent=2)+"\n")
    print("D3_REFACTOR "+json.dumps(summary,separators=(",",":")),flush=True)
if __name__=="__main__":main()
