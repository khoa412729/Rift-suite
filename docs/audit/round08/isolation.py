"""Test-only audit of actual imports, build reads, packaging, CI and file-origin runtime."""
import ast,collections,fnmatch,hashlib,io,json,os,re,runpy,subprocess,sys,tempfile,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
BASE="b9508bc26aca9b59e023c905ce95f4c3368d5f29"
OUT=Path("/tmp/r08-isolation.json")
MODULES=("core","laboratory","strategy","yi-lab")
rows=[]
def emit(group,**v):
    row={"group":group,**v};rows.append(row);print("R08_ISOLATION "+json.dumps(row,separators=(",",":")),flush=True)
def sha(b):return hashlib.sha256(b).hexdigest()
def git(*a):return subprocess.check_output(["git",*a],cwd=ROOT)
def files():return [ROOT/x for x in git("ls-files","-z",*MODULES,"migration").decode().split("\0") if x]
def source_graph():
    tracked=files(); edges=[]; parse_errors=[]; counts=collections.Counter()
    for f in tracked:
        if f.suffix!=".py":continue
        rel=f.relative_to(ROOT).as_posix();counts[rel.split("/")[0]]+=1
        try: tree=ast.parse(f.read_text())
        except (SyntaxError,UnicodeError) as e:parse_errors.append([rel,str(e)]);continue
        for n in ast.walk(tree):
            if isinstance(n,ast.Import): names=[a.name for a in n.names]
            elif isinstance(n,ast.ImportFrom):names=["."*n.level+(n.module or "")]
            else:continue
            for name in names:edges.append({"file":rel,"line":n.lineno,"import":name})
    # Inventory raw import declarations, including stdlib/tool imports; not a resolved transitive graph.
    graph={"python_files":dict(counts),"import_declarations":len(edges),"parse_errors":parse_errors,"imports":edges}
    Path("/tmp/r08-python-imports.json").write_text(json.dumps(graph,indent=2))
    emit("static_import_inventory",python_files=dict(counts),import_declarations=len(edges),parse_errors=parse_errors)
    assert not parse_errors
def child(code,location,*args):
    # Trace real Python-side opens and block Internet sockets. This does not instrument Node or OS subprocesses.
    wrapper=Path(__file__).with_name("trace_child.py")
    proc=subprocess.run([sys.executable,str(wrapper),str(ROOT),code,*map(str,args)],cwd=location,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    if proc.returncode: print(proc.stdout,flush=True);raise RuntimeError("native child failed: "+code)
    result=proc.stdout
    data=json.loads(result.split("R08_TRACE ",1)[1])
    return data
def build_package():
    with tempfile.TemporaryDirectory(prefix="r08-") as td:
        tmp=Path(td)
        lab=ROOT/"laboratory";strategy=ROOT/"strategy"
        core=child("core",ROOT/"core")
        assert core["result"]["files"]==23 and core["result"]["release"]=="BLOCKED" and core["result"]["raw_r2_members"]==0
        emit("core_package",**core)
        lb=child("lab",lab,tmp/"candidate.zip")
        assert lb["result"]["primary_sha256"]=="2c347d7a22e2440bebba6f6349834ee1d0abed37b4a5881b941472d9195a5b36"
        assert lb["result"]["compat_sha256"]=="8fe4b0ff420420880f2c697de47f11a019b381ebc4fdba5333e6f987611197b9"
        assert lb["result"]["compat_excluded"] and lb["result"]["manifest_status"]=="BLOCKED"
        emit("lab_candidate_packaging_only",**lb)
        st=child("strategy",strategy,tmp/"strategy.html")
        assert st["result"]["repeat_equal"] and st["result"]["script_blocks"]==3
        emit("strategy_build",**st)
        yi=child("yi",ROOT/"yi-lab")
        assert not yi["result"]["client_verified"] and yi["result"]["repeat_equal"]
        emit("yi_runtime",**yi)
        # Source-origin identity and archive fixture reads, no git fetch.
        fixture=child("archive",ROOT)
        assert fixture["result"]["verified"]==24
        emit("strategy_qa_archive",**fixture)
        # Actual file origin in a directory containing ONLY the standalone HTML.
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            browser=pw.chromium.launch(args=["--no-sandbox"])
            for name,src in [("laboratory",lab/"Rift_Laboratory_v1_1_preview.html"),("strategy",tmp/"strategy.html")]:
                d=tmp/name;d.mkdir();f=d/"standalone.html";f.write_bytes(src.read_bytes())
                ctx=browser.new_context(offline=True,service_workers="block")
                requests=[];errors=[];page=ctx.new_page()
                page.on("request",lambda r:requests.append(r.url) if r.url.startswith(("http:","https:","ws:","wss:")) else None)
                page.on("pageerror",lambda e:errors.append(str(e)))
                ctx.route("**/*",lambda route:route.abort() if route.request.url.startswith(("http:","https:","ws:","wss:")) else route.continue_())
                page.goto(f.as_uri(),wait_until="load")
                assert page.evaluate("location.protocol")== "file:"
                if name=="laboratory":
                    outcome=page.evaluate("""()=>{const s={...defaultLabR3('Lux'),allowBaseline:true,mode:'auto',seconds:4,itemsA:[],runesA:[]}; const a=ResearchAPI.compare(s).A; rwGo('knowledge');rwGo('combat');return {ok:!!a.result,core:LAB_IDENTITY.core,patch:LAB_IDENTITY.patch}}""")
                else:
                    outcome=page.evaluate("""()=>{S=cp(DEFAULT);S.mode='quick';S.role=1;S.depth=0;S.picks={B2:{n:'Jarvan IV',r:1}};reindex();save();render();return {ok:typeof stratBrief()==='string'&&stratContext().n==='Jarvan IV',save_version:DEFAULT.version}}""")
                assert outcome["ok"] and not requests and not errors,(name,outcome,requests,errors)
                emit("offline_file_origin",module=name,sha256=sha(f.read_bytes()),outcome=outcome,http_requests=requests,page_errors=errors,isolated_files=1,browser=browser.version)
                ctx.close()
            browser.close()
def ci():
    workflows={}
    for m in MODULES:
        s=(ROOT/(".github/workflows/suite-"+m+".yml")).read_text()
        # Actual simple inline GitHub path filters; patterns here use only literal paths and ** suffix.
        workflows[m]={}
        for event in ("push","pull_request"):
            section=s.split("\n  "+event+":\n",1)[1]
            section="\n".join(section.splitlines()[:2])
            line=re.search(r"paths: \[([^\]]+)\]",section)[1]
            patterns=re.findall(r"'([^']+)'",line)
            assert all("*" not in x or x.endswith("/**") for x in patterns)
            workflows[m][event]=patterns
    cases=[]
    paths=["laboratory/core/Rift_Data_Pack_7_3g_v10_4_5_R2.json","laboratory/dev/combat_stats.js","core/knowledge/research.json","strategy/v1c/src/core_engine.js","yi-lab/yilab/combat.py","migration/read_checkpoint.py","migration/strategy-checkpoints.json","docs/audit/round07/contract.json"]
    for path in paths:
        cases.append({"path":path,**{ev:[m for m in MODULES if any(path.startswith(x[:-2]) if x.endswith("/**") else path==x for x in workflows[m][ev])] for ev in ("push","pull_request")}})
    r=cases[0];assert set(r["push"])=={"core","laboratory","yi-lab"} and set(r["pull_request"])<={"core","laboratory","yi-lab"} and "laboratory" in r["pull_request"],(r,workflows)
    emit("ci_trigger_inventory",workflows=workflows,cases=cases,findings=[{"id":"FA-11","status":"OPEN" if set(r["push"])-set(r["pull_request"]) else "NO_GAP","missing_pr":sorted(set(r["push"])-set(r["pull_request"])),"detail":"Pinned Laboratory input PR trigger asymmetry; proposed symmetry only; no workflow changed."}])
def main():
    try:source_graph();ci();build_package()
    finally:OUT.write_text(json.dumps({"schema":1,"tested_commit":os.environ.get("GITHUB_SHA"),"rows":rows},indent=2)+"\n")
if __name__=="__main__":main()
