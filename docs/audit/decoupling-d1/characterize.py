"""D1 first characterization slice. No product writes, no raw data artifacts.
Snapshot arrays are atomic, not individual writes; equal net state does not prove purity.
"""
import collections, json, re, tempfile, subprocess, hashlib, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"decoupling"))
from inventory import atom, compare, pointer, kind, MISSING, same

ROOT=Path(__file__).resolve().parents[3]
BASE="6f613fe2d074fe2b5a9391d58fd5acefa55d5038"
D0="4e755b744b734f7c67a0adcf20c21b53bd07a90b"
LAB=ROOT/"laboratory"
OUT=Path("/tmp/d1-metadata"); OUT.mkdir(exist_ok=True)
SITES=["installPurchase104","installPurchase104","install1041","installChampion1045","install1045B"]
LINES=[908,933,976,1089,1109]
CALL=re.compile(r"\b(installPurchase104|install1041|installChampion1045|install1045B)\(FOUNDATION\);")
INITIAL="const KDB=FOUNDATION;"
FINAL="freezeCore(FOUNDATION);"
HTMLS=["Rift_Laboratory_v1_1_preview.html","qa/v11/legacy_compat.html"]
def need(ok,msg):
    if not ok: raise AssertionError(msg)
def read(p): return json.loads((ROOT/p).read_text())
def write(p,o): (OUT/p).write_text(json.dumps(o,ensure_ascii=False,indent=2,allow_nan=False)+"\n")
def git(*args): return subprocess.check_output(["git",*args],cwd=ROOT).decode()
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def protected():
    original={s.split("\t",1)[1]:s.split("\t",1)[0] for s in git("ls-tree","-r",BASE).splitlines()}
    current={s.split("\t",1)[1]:s.split("\t",1)[0] for s in git("ls-tree","-r","HEAD").splitlines()}
    need(all(current.get(p)==v for p,v in original.items()),"baseline blob changed")
    pins=read("laboratory/quality/pins.json")["sha256"]
    need(len(pins)==6 and all(sha(LAB/p)==v for p,v in pins.items()),"pins")
    source=(LAB/"dev/engine_part3.js").read_text().splitlines()
    need([(i+1,CALL.search(s)[1]) for i,s in enumerate(source) if CALL.search(s)]==list(zip(LINES,SITES)),"callsite drift")
    return len(original),len(pins)
def patch_html(s):
    need(s.count(INITIAL)==1 and s.count(FINAL)==1,"snapshot boundary")
    matches=list(CALL.finditer(s))
    need([m[1] for m in matches]==SITES,"installer sequence")
    need(s.index(INITIAL)<matches[0].start()<matches[-1].end()<s.index(FINAL),"boundary order")
    def snap(label):
        return 'globalThis.__riftD1.push(['+json.dumps(label)+',JSON.stringify(FOUNDATION)]);'
    s=s.replace(INITIAL,INITIAL+'globalThis.__riftD1=[];'+snap("initial"),1)
    it=iter(range(1,6))
    def around(m):
        n=next(it)
        return snap(f"before-{n}")+m[0]+snap(f"after-{n}")
    s=CALL.sub(around,s)
    return s.replace(FINAL,FINAL+snap("frozen"),1)
def open_html(browser,path,instrumented):
    ctx=browser.new_context(offline=True,service_workers="block")
    page=ctx.new_page(); requests=[]; errors=[]
    page.on("request",lambda r:requests.append(1) if r.url.startswith(("http:","https:","ws:","wss:")) else None)
    page.on("pageerror",lambda e:errors.append(1))
    page.goto(path.as_uri(),wait_until="load")
    state=page.evaluate("""instrumented=>({final:JSON.stringify(FOUNDATION),alias:KDB===FOUNDATION,frozen:Object.isFrozen(FOUNDATION),identity:LAB_IDENTITY,snapshots:instrumented?globalThis.__riftD1:null})""",instrumented)
    ctx.close()
    need(not requests and not errors and state["alias"] and state["frozen"],"offline runtime invariant")
    return state
def transition(a,b,label,site=None):
    aa,bb=dict(atom(a)),dict(atom(b)); rows=[]
    for p in sorted(aa.keys()|bb.keys()):
        status=compare(aa.get(p,MISSING),bb.get(p,MISSING))
        if status not in ("SAME","SAME_NULL"):
            rows.append({"path":pointer(p),"kind":kind(p),"status":status,"window":label,"site":site,
                         "source_scope":"UNREVIEWED","activation_allowed":False})
    return rows
def trace(browser,name,pack):
    raw=LAB/name
    with tempfile.TemporaryDirectory() as d:
        f=Path(d)/"instrumented.html"
        f.write_text(patch_html(raw.read_text()),encoding="utf-8")
        baseline=open_html(browser,raw,False)
        observed=open_html(browser,f,True)
    need(baseline["identity"]==observed["identity"] and same(json.loads(baseline["final"]),json.loads(observed["final"])),"instrumentation altered final state")
    need(same(pack,json.loads(baseline["final"])),"pinned R2 final mismatch")
    snaps=[(label,json.loads(data)) for label,data in observed["snapshots"]]
    expected=["initial"]+[s+str(i) for i in range(1,6) for s in ("before-","after-")]+["frozen"]
    need([a for a,b in snaps]==expected,"snapshot order")
    need(same(snaps[-1][1],json.loads(observed["final"])),"post-freeze final mismatch")
    rows=[]; windows=[]
    for (l,a),(r,b) in zip(snaps,snaps[1:]):
        site=None
        if l.startswith("before-") and r=="after-"+l.split("-")[1]:
            i=int(l.split("-")[1])-1
            site={"file":"laboratory/dev/engine_part3.js","line":LINES[i],"symbol":SITES[i],"ordinal":i+1}
        changes=transition(a,b,l+" -> "+r,site)
        rows+=changes
        windows.append({"from":l,"to":r,"site":site,"net_changed_paths":len(changes),
                        "counts":dict(collections.Counter(x["status"] for x in changes))})
    return {"html":name,"sha256":sha(raw),"identity":baseline["identity"],"windows":windows,"path_transitions":rows,
            "final_structural_parity":True,"offline":True,"limitations":"Net structural deltas, arrays atomic. No proof of intermediate reads, transient mutations, aliases, source rights or game truth."}
def queue(row):
    d,f=row["domain"],row["field"]
    if row["lab_mapping"]: return "EXISTING_D0_CANDIDATE_SCOPE_REVIEW"
    if f.startswith("availability.") or d in ("patch","ranked_stat","game_rule"): return "KNOWLEDGE_CONTEXT_REVIEW"
    if d=="champion" and f.startswith("balance."): return "MODE_VARIANT_REVIEW"
    if d=="ability": return "SLOT_COMPONENT_UNIT_CONDITION_REVIEW"
    if d=="item": return "ITEM_STAT_RECIPE_TRIGGER_REVIEW"
    if d=="rune": return "RUNE_VARIANT_TRIGGER_REVIEW"
    if d=="spell": return "SPELL_EXECUTION_CONTRACT_REVIEW"
    if d=="mechanic": return "MECHANIC_FORMULA_POLICY_REVIEW"
    if d in ("objective","map"): return "SCENARIO_DEPENDENCY_REVIEW"
    return "UNCLASSIFIED_REVIEW_REQUIRED"
def field_queue():
    old=read("docs/audit/decoupling/core_field_ownership.json")["fields"]
    registry=read("core/knowledge/fields.json")["domains"]
    need(len(old)==242 and {(r["domain"],r["field"]) for r in old}=={(d,f) for d,fs in registry.items() for f in fs},"field coverage")
    need(len({(r["domain"],r["field"]) for r in old})==242,"duplicate field")
    out=[]
    for row in old:
        d,f=row["domain"],row["field"]
        need(row["type_unit"]==registry[d][f],"unit/schema drift")
        out.append({**row,"review_queue":queue(row),"semantic_equivalence":"NOT_ESTABLISHED",
                    "scope_equivalence":"NOT_ESTABLISHED","activation_allowed":False})
    return out
def main():
    n,p=protected()
    need(compare(MISSING,None)=="RIGHT_ONLY" and compare(False,0)=="DIFFERENT","null/boolean guard")
    need(transition({"x":[1]},{"x":[2]},"test")[0]["path"]=="/x","atomic arrays")
    pack=read("laboratory/core/Rift_Data_Pack_7_3g_v10_4_5_R2.json")
    with sync_playwright() as pw:
        browser=pw.chromium.launch(args=["--no-sandbox"])
        traces=[trace(browser,name,pack) for name in HTMLS]
        browser.close()
    # Both retained candidate artifacts must agree on observed ordered net transitions.
    need(traces[0]["path_transitions"]==traces[1]["path_transitions"],"primary/compat trace difference: review")
    fields=field_queue()
    write("override_trace.json",traces)
    write("field_review_queue.json",fields)
    summary={"baseline":BASE,"d0":D0,"tested_commit":git("rev-parse","HEAD").strip(),"protected_blobs":n,"pins":p,
      "field_count":len(fields),"review_queues":dict(collections.Counter(r["review_queue"] for r in fields)),
      "windows":traces[0]["windows"],"primary_compat_net_parity":True,
      "activation_allowed":False,"release":"BLOCKED","d1_acceptance":"PARTIAL_CHARACTERIZATION_ONLY"}
    write("summary.json",summary); print(json.dumps(summary,ensure_ascii=True))
if __name__=="__main__": main()
