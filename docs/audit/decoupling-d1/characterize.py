"""D1 first characterization slice. No product writes, no raw data artifacts.
Snapshot arrays are atomic, not individual writes; equal net state does not prove purity.
"""
import collections, json, re, tempfile, subprocess, hashlib, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"decoupling"))
from inventory import atom, compare, pointer, kind, MISSING, same, slug, index, resolve, link_claim, get, source_inventory

ROOT=Path(__file__).resolve().parents[3]
BASE="6f613fe2d074fe2b5a9391d58fd5acefa55d5038"
D0="4e755b744b734f7c67a0adcf20c21b53bd07a90b"
LAB=ROOT/"laboratory"
OUT=Path("/tmp/d1-metadata"); OUT.mkdir(exist_ok=True)
SITES=["installPurchase104","installPurchase104","install1041","installChampion1045","install1045B"]
LINES=[908,933,976,1089,1109]
CALL=re.compile(r"\b(installPurchase104|install1041|installChampion1045|install1045B)\(FOUNDATION\);")
ALIASES=[("KDB.economy1043=ECON1043;",1028,"economy1043"),("KDB.mechanisms1044=MECH1044;",1071,"mechanisms1044")]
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
    need(all(source[line-1].strip()==expr for expr,line,_ in ALIASES),"alias write drift")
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
    for expr,line,key in ALIASES:
        need(s.count(expr)==1,"alias write marker "+key)
        s=s.replace(expr,snap("before-"+key)+expr+snap("after-"+key),1)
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
    need(baseline["identity"]==observed["identity"] and baseline["final"]==observed["final"],"instrumentation altered final serialization/key order")
    need(same(pack,json.loads(baseline["final"])),"pinned R2 final mismatch")
    snaps=[(label,json.loads(data)) for label,data in observed["snapshots"]]
    expected=["initial"]+[s+str(i) for i in range(1,4) for s in ("before-","after-")]+[s+key for _,_,key in ALIASES for s in ("before-","after-")]+[s+str(i) for i in range(4,6) for s in ("before-","after-")]+["frozen"]
    need([a for a,b in snaps]==expected,"snapshot order")
    need(same(snaps[-1][1],json.loads(observed["final"])),"post-freeze final mismatch")
    rows=[]; windows=[]
    for (l,a),(r,b) in zip(snaps,snaps[1:]):
        site=None
        if l.startswith("before-") and l.split("-")[1].isdigit() and r=="after-"+l.split("-")[1]:
            i=int(l.split("-")[1])-1
            site={"file":"laboratory/dev/engine_part3.js","line":LINES[i],"symbol":SITES[i],"ordinal":i+1}
        for _,line,key in ALIASES:
            if (l,r)==("before-"+key,"after-"+key):
                site={"file":"laboratory/dev/engine_part3.js","line":line,"symbol":"KDB."+key,"ordinal":None}
        changes=transition(a,b,l+" -> "+r,site)
        if site and site["symbol"].startswith("KDB."):
            need(all(x["path"].startswith("/"+site["symbol"].split(".")[1]) for x in changes),"alias write unexpected section")
        for row in changes:
            row.update(provenance(a,b,row["path"]))
        if site is None: need(not changes,"unattributed net mutation "+l+" -> "+r)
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

def provenance(a,b,path):
    parts=[p.replace("~1","/").replace("~0","~") for p in path[1:].split("/")]
    # Collect explicit source keys only from the changed node and nearest containing row.
    # Never infer source authority from a URL, a neighboring row or a numeric match.
    def refs(data):
        catalog=data.get("sources",{})
        out=set()
        def gather(v):
            if isinstance(v,dict):
                for k,x in v.items():
                    if k in ("source","metaSource") and isinstance(x,str) and x in catalog: out.add(x)
                    elif isinstance(x,(dict,list)): gather(x)
            elif isinstance(v,list):
                for x in v: gather(x)
        if parts[0]=="sources" and len(parts)>1 and parts[1] in catalog: return [parts[1]]
        v=get(data,*parts)
        if v is not MISSING: gather(v)
        # Ancestor direct reference only; do not collect siblings' source references.
        for i in range(len(parts)-1,0,-1):
            v=get(data,*parts[:i])
            if isinstance(v,dict):
                direct={v[k] for k in ("source","metaSource") if isinstance(v.get(k),str) and v[k] in catalog}
                if direct:
                    out.update(direct); break
        return sorted(out)
    before,after=refs(a),refs(b)
    return {"before_source_ids":before,"after_source_ids":after,
      "source_link_status":"LOCAL_REFERENCE_ONLY" if before or after else "UNRESOLVED_OR_NOT_APPLICABLE",
      "variant_scope":"NOT_ESTABLISHED","rights_clearance":False}
def unique_index(names):
    z=index(names)
    return z
def candidate_id(domain,name):
    return domain+":"+slug(name)
def entity_crosswalk(pack,knowledge,claims):
    rows=[]
    champs=unique_index(pack["stats"]); items=unique_index(pack["items"]); runes=unique_index(pack["runes"])
    for domain,table in (("champion",champs),("item",items),("rune",runes)):
        for key,names in sorted(table.items()):
            rows.append({"candidate_entity_id":domain+":"+key,"legacy_names":names,
              "status":"UNIQUE_NORMALIZED_NAME_CANDIDATE" if len(names)==1 else "AMBIGUOUS",
              "authority":"PINNED_R2_UNCHANGED","activation_allowed":False})
    slots=[]; components=[]
    for c in knowledge["champions"]:
        n=c["name"]; cid=candidate_id("champion",n)
        need(resolve(champs,slug(n))==n,"ambiguous champion name "+n)
        by_slot={a["slot"]:a for a in pack["abilities"][n]}
        need(len(by_slot)==len(pack["abilities"][n]),"duplicate slot")
        for a in c["abilities"]:
            slot=a["slot"]; need(slot in by_slot,"unmatched slot")
            slots.append({"entity_id_candidate":"ability:"+slug(n)+"-"+slot.lower(),"legacy_name":n,"slot":slot,
              "status":"SLOT_ID_CANDIDATE","scope_equivalence":"NOT_ESTABLISHED","activation_allowed":False})
        for e in pack["combat"]["effects"].get(n,[]):
            # Key is an exact legacy component locator, not a generated gameplay identity.
            components.append({"entity_id_candidate":"ability:"+slug(n)+"-"+e["slot"].lower(),
              "legacy_name":n,"slot":e["slot"],"component_key":e["key"],"kind":e["kind"],
              "source_id":e.get("source"),"patch":e.get("patch"),"condition_present":bool(e.get("condition")),
              "status":"LEGACY_COMPONENT_LOCATOR_ONLY","activation_allowed":False})
    need(len(slots)==715 and len({r["entity_id_candidate"] for r in slots})==715,"slot identity")
    need(len({(r["legacy_name"],r["slot"],r["component_key"]) for r in components})==len(components),"component collision")
    known={r["candidate_entity_id"]:r for r in rows}
    known.update({r["entity_id_candidate"]:r for r in slots})
    links=[]
    for r in claims:
        match=known.get(r["entity_id"])
        state=match["status"] if match else "NO_EXACT_NORMALIZED_ENTITY_CANDIDATE"
        links.append({"claim_id":r["id"],"entity_id":r["entity_id"],"entity_link":state,
          "patch":r["patch"],"region":r["region"],"mode":r["mode"],"unit":r["unit"],
          "source_id":r.get("source_id"),"scope_equivalence":"NOT_ESTABLISHED","activation_allowed":False})
    return {"entities":rows,"slots":slots,"components":components,"claim_entity_links":links}
# Explicit candidates; percent-point fields require conversion, not automatic factual substitution.
EXTRA_ITEM={
 "stats.heal_shield_power":("healShield","ratio","RATIO_TO_PERCENT_POINTS"),
 "stats.armor_penetration":("armorPenPct","ratio","PERCENT_ONLY_FLAT_DISTINCT"),
 "stats.movement_speed_bonus":("msPct","ratio","PERCENT_ONLY_FLAT_DISTINCT")}
def extended_claims(pack,claims):
    rows=[]
    for r in claims:
        row=link_claim(r,pack)
        row["source_id"]=r.get("source_id")
        row["candidate_origin"]="D0" if row["mapping"]!="UNREVIEWED_SEMANTIC_MAPPING" else "UNMAPPED"
        d,f=r["domain"],r["field"]
        if d=="item" and f in EXTRA_ITEM:
            key,unit,policy=EXTRA_ITEM[f]; n=resolve(index(pack["items"]),r["entity_id"].split(":",1)[1])
            row.update(candidate_origin="D1",mapping="CONDITIONAL_STAT_CANDIDATE",comparison="NOT_COMPARED",unit_policy=policy)
            if n:
                v=get(pack,"items",n,"stats",key)
                row.update(path=pointer(("items",n,"stats",key)),value_state="ABSENT" if v is MISSING else "NULL" if v is None else "PRESENT")
            if r["unit"]!=unit: row["mapping"]="UNIT_REVIEW_REQUIRED"
        rows.append(row)
    need(len(rows)==len(claims) and all(not r["activation_allowed"] and r["scope_equivalence"]=="NOT_ESTABLISHED" for r in rows),"claim scope")
    return rows
def source_links(pack,knowledge,claims):
    core=read("core/sources/registry.json")["sources"]
    byid={r["id"]:r for r in core}
    links=[]
    for r in claims:
        # Exact URL only; preserve review status and upstream as recorded, not inferred.
        source=byid.get(r.get("source_id"),{})
        ids=sorted(k for k,v in pack["sources"].items() if v.get("url") and v["url"]==r.get("source_locator"))
        links.append({"claim_id":r["id"],"core_source_id":r.get("source_id"),"lab_exact_locator_ids":ids,
            "core_upstream_family":source.get("upstream_family"),"core_rights_review":source.get("rights_review"),
            "upstream_equivalence":"NOT_ESTABLISHED","rights_clearance":False})
    return links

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
    claims=read("core/knowledge/research.json")["records"]
    knowledge=read("laboratory/core/Rift_Champion_Knowledge_v10_4_5_R2.json")
    cross=entity_crosswalk(pack,knowledge,claims)
    mapped=extended_claims(pack,claims)
    sources=source_links(pack,knowledge,claims)
    write("entity_slot_component_crosswalk.json",cross)
    write("extended_claim_crosswalk.json",mapped)
    write("claim_source_locator_crosswalk.json",sources)
    # Prior run showed 77 net additions in the inter-installer window; reconcile exactly.
    alias_rows=[x for x in traces[0]["path_transitions"] if x["site"] and x["site"]["symbol"].startswith("KDB.")]
    need(len(alias_rows)==77 and all(x["status"]=="RIGHT_ONLY" for x in alias_rows),"alias delta reconciliation")
    need(provenance({},{"sources":{"s":{}},"x":{"source":"s","v":2}},"/x/v")["after_source_ids"]==["s"],"local source guard")
    need(provenance({},{"sources":{"s":{}},"x":{"other":{"source":"s"},"v":2}},"/x/v")["after_source_ids"]==[],"no sibling attribution")
    write("override_trace.json",traces)
    write("field_review_queue.json",fields)
    summary={"baseline":BASE,"d0":D0,"tested_commit":git("rev-parse","HEAD").strip(),"protected_blobs":n,"pins":p,
      "field_count":len(fields),"review_queues":dict(collections.Counter(r["review_queue"] for r in fields)),
      "windows":traces[0]["windows"],"primary_compat_net_parity":True,
      "entity_rows":len(cross["entities"]),"slot_rows":len(cross["slots"]),"component_rows":len(cross["components"]),
      "claim_entity_links":dict(collections.Counter(x["entity_link"] for x in cross["claim_entity_links"])),
      "d1_conditional_claims":sum(x["candidate_origin"]=="D1" for x in mapped),
      "claim_exact_locator_links":sum(bool(x["lab_exact_locator_ids"]) for x in sources),
      "local_source_reference_transitions":sum(x["source_link_status"]=="LOCAL_REFERENCE_ONLY" for x in traces[0]["path_transitions"]),
      "alias_transitions":len(alias_rows),
      "activation_allowed":False,"release":"BLOCKED","d1_acceptance":"PARTIAL_CHARACTERIZATION_ONLY"}
    write("summary.json",summary); print(json.dumps(summary,ensure_ascii=True))
if __name__=="__main__": main()
