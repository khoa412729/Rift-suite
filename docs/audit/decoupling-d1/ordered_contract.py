"""D1 slice 04: test-only runtime observation and guarded ordered delta replay.
No extracted data or modified HTML is written to the report directory.
"""
import collections,copy,json,os,subprocess,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
from characterize import LAB,OUT,HTMLS,patch_html,open_html,need,protected,read,write,git,same,atom,MISSING,compare
HERE=Path(__file__).resolve().parent
STAGES=["purchase-1","purchase-2","purchase-audit","economy","mechanisms","champion","champion-b"]
COUNTS=[308,105,1174,29,48,398,202]
def ordered(a,b):
    if isinstance(a,dict) and isinstance(b,dict):
        return list(a)==list(b) and all(ordered(a[k],b[k]) for k in a)
    if isinstance(a,list) and isinstance(b,list):
        return len(a)==len(b) and all(ordered(x,y) for x,y in zip(a,b))
    return same(a,b)
def compile_delta(a,b):
    # Only in memory. Explicit presence and ordering, arrays atomic.
    if isinstance(a,dict) and isinstance(b,dict):
        return ("object",list(a),list(b),{k:compile_delta(a[k],b[k]) for k in a.keys()&b.keys() if not ordered(a[k],b[k])},
                {k:copy.deepcopy(a[k]) for k in a.keys()-b.keys()},{k:copy.deepcopy(b[k]) for k in b.keys()-a.keys()})
    return ("replace",copy.deepcopy(a),copy.deepcopy(b))
def apply_delta(a,op):
    if op[0]=="replace":
        need(ordered(a,op[1]),"replacement precondition")
        return copy.deepcopy(op[2])
    _,old_order,new_order,changes,removed,added=op
    need(isinstance(a,dict) and list(a)==old_order,"object keys/order precondition")
    for k,v in removed.items():need(ordered(a[k],v),"deletion precondition")
    need(all(k not in a for k in added),"addition precondition")
    return {k:copy.deepcopy(added[k]) if k in added else apply_delta(a[k],changes[k]) if k in changes else copy.deepcopy(a[k]) for k in new_order}
def expect_reject(f,label):
    try:f()
    except AssertionError:return
    raise AssertionError("expected rejection: "+label)
def replay(snapshots):
    states=[(k,json.loads(v)) for k,v in snapshots]
    need(len(states)==16,"snapshot length")
    cur=copy.deepcopy(states[0][1]);result=[];stage_ops=[]
    for (l,a),(r,b) in zip(states,states[1:]):
        need(ordered(cur,a),"prior-stage full-state guard")
        op=compile_delta(a,b)
        aa,bb=dict(atom(a)),dict(atom(b))
        delta=sum(compare(aa.get(p,MISSING),bb.get(p,MISSING)) not in ("SAME","SAME_NULL") for p in aa.keys()|bb.keys())
        cur=apply_delta(cur,op)
        need(ordered(cur,b),"ordered replay drift")
        if l.startswith("before-") and r=="after-"+l.removeprefix("before-"):
            result.append({"stage":STAGES[len(result)],"net_paths":delta});stage_ops.append((a,op))
        else:need(delta==0 and ordered(a,b),"gap order/values drift")
    need([x["net_paths"] for x in result]==COUNTS,"expected mutation count")
    expect_reject(lambda:apply_delta(stage_ops[0][0],stage_ops[1][1]),"wrong stage order")
    return result,cur
def runtime_probe(browser,raw,temp):
    proc=subprocess.run(["node",str(HERE/"initialization_probe.cjs"),str(raw),str(temp)],check=True,capture_output=True,text=True,
      env={**os.environ,"NODE_PATH":os.environ.get("NODE_PATH") or subprocess.check_output(["npm","root","-g"],text=True).strip()})
    static=json.loads(proc.stdout)
    ctx=browser.new_context(offline=True,service_workers="block");page=ctx.new_page()
    requests=[];errors=[]
    page.on("request",lambda r:requests.append(1) if r.url.startswith(("http:","https:","ws:","wss:")) else None)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(temp.as_uri(),wait_until="load")
    need(not errors and not requests,"instrumentation page error or network")
    report=page.evaluate("""()=>({final:JSON.stringify(FOUNDATION),identity:LAB_IDENTITY,alias:KDB===FOUNDATION,frozen:Object.isFrozen(FOUNDATION),trace:globalThis.__d1RuntimeTrace.report()})""")
    ctx.close()
    need(report["alias"] and report["frozen"],"runtime invariant")
    return static,report
def counts(rows):
    out=collections.Counter()
    for x in rows:out[x["key"][0]]+=x["count"]
    return dict(out)
def main():
    protected()
    # Synthetic controls: null is not absent, order is meaningful, boolean not a number.
    a={"x":None,"y":[0]};b={"y":[False],"z":None}
    op=compile_delta(a,b);need(ordered(apply_delta(a,op),b),"null/boolean/order control")
    expect_reject(lambda:apply_delta({"y":[0],"x":None},op),"key order")
    expect_reject(lambda:apply_delta({"x":False,"y":[0]},op),"old value")
    reports=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(args=["--no-sandbox"])
        for name in HTMLS:
            raw=LAB/name
            with tempfile.TemporaryDirectory() as t:
                tmp=Path(t);snap=tmp/"snapshot.html";snap.write_text(patch_html(raw.read_text()))
                original=open_html(browser,raw,False);observed=open_html(browser,snap,True)
                stages,replayed=replay(observed["snapshots"])
                static,runtime=runtime_probe(browser,raw,tmp/"probe.html")
            need(original["final"]==observed["final"]==runtime.pop("final"),"probe final serialization parity")
            need(original["identity"]==runtime["identity"]==observed["identity"],"identity")
            need(ordered(replayed,json.loads(original["final"])),"final replay")
            trace=runtime["trace"]
            need(any(x["key"][2]=="db" and x["key"][3]=="" for x in trace["parameter_aliases"]),"root db alias not observed")
            need(all(any(x["key"][0]==stage for x in trace["accesses"]) for stage in STAGES),"missing stage receiver observations")
            report={"file":name,"static":static,"trace":trace,"replay":stages,
                "access_counts":counts(trace["accesses"]),"entry_counts":counts(trace["entries"]),
                "parameter_alias_counts":counts(trace["parameter_aliases"]),
                "final_serialization_parity":True,"replay_parity":True,"activation_allowed":False}
            reports.append(report)
        browser.close()
    write("initialization_probe.json",reports)
    summary={"tested_commit":git("rev-parse","HEAD").strip(),"reports":[{k:v for k,v in x.items() if k not in ("trace","static")} | {"static":{k:v for k,v in x["static"].items() if k!="wrapperAssignments"},"mutable_wrapper_candidates":len(x["static"]["wrapperAssignments"]),"observed_alias_rows":len(x["trace"]["parameter_aliases"]),"distinct_access_rows":len(x["trace"]["accesses"])} for x in reports],
      "negative_controls":4,"limitations":"Identifier receiver observations only; graph refreshed at stage boundaries. Newly allocated objects inside a stage, complex receivers, expression-bodied functions, initializer expressions and async work may be missed. No proof of exhaustive reads/writes or safe installer bypass. Delta replay is a detached data-only contract, not an executable replacement.",
      "activation_allowed":False,"release":"BLOCKED"}
    write("slice04_summary.json",summary);print("D1_SLICE04 "+json.dumps(summary,ensure_ascii=True))
if __name__=="__main__":main()
