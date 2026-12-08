"""Decoupling audit: metadata only, all structured paths; explicit reviewed crosswalk candidates.
Runtime values read in isolated Chromium from existing pinned standalone HTML, not exported.
Arrays are atomic in structural inventory; ability/knowledge crosswalk aligns by stable slot.
"""
import collections,hashlib,json,re,subprocess,sys,tempfile,unicodedata
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]; LAB=ROOT/"laboratory"
BASE="6f613fe2d074fe2b5a9391d58fd5acefa55d5038"
OUT=Path("/tmp/decoupling");OUT.mkdir(exist_ok=True)
PACK="laboratory/core/Rift_Data_Pack_7_3g_v10_4_5_R2.json"
KNOW="laboratory/core/Rift_Champion_Knowledge_v10_4_5_R2.json"
HTML=LAB/"Rift_Laboratory_v1_1_preview.html"
MISSING=object()
def git(*a):return subprocess.check_output(["git",*a],cwd=ROOT)
def read(p):return json.loads((ROOT/p).read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def save(n,o): (OUT/n).write_text(json.dumps(o,ensure_ascii=False,indent=2,allow_nan=False)+"\n")
def emit(k,o):print("KS_"+k+" "+json.dumps(o,ensure_ascii=True,separators=(",",":")),flush=True)
def require(ok,msg):
    if not ok:raise AssertionError(msg)
def pointer(p):return "/"+"/".join(str(x).replace("~","~0").replace("/","~1") for x in p)
def atom(x,p=()):
    if isinstance(x,dict) and x:
        for k,v in x.items():yield from atom(v,p+(k,))
    else:yield p,x
def same(a,b):
    if a is MISSING or b is MISSING:return a is b
    # bool is not a numeric value; preserve type semantics, permit JSON number int/float equality.
    if isinstance(a,bool) or isinstance(b,bool):return type(a)==type(b) and a==b
    if isinstance(a,dict) and isinstance(b,dict):return a.keys()==b.keys() and all(same(a[k],b[k]) for k in a)
    if isinstance(a,list) and isinstance(b,list):return len(a)==len(b) and all(same(x,y) for x,y in zip(a,b))
    return a==b
def compare(a,b):
    if a is MISSING and b is MISSING:return "BOTH_ABSENT"
    if a is MISSING:return "RIGHT_ONLY"
    if b is MISSING:return "LEFT_ONLY"
    if same(a,b):return "SAME_NULL" if a is None else "SAME"
    return "DIFFERENT"
def kind(p):
    s=p[0];sub=p[1] if len(p)>1 else ""
    if s in ("schema","targetPatch","sourceVersion","version","revision"):return "IDENTITY"
    if s in ("sources","patch") or (s=="combat" and sub=="conflicts"):return "EVIDENCE_REGISTRY"
    if s in ("stats","growth","abilities","items","runes"):return "FACTUAL_CANDIDATE"
    if s=="combat":
        if sub in ("effects","passives","runeEffects","asFormula"):return "MIXED_FORMULA_DEFINITION"
        if sub in ("attackSpeed","recipes","components"):return "FACTUAL_CANDIDATE"
    if s=="champion1045":
        if sub in ("adapters","scope","missingAS","revisionEvidence","asConflicts","patchOverrides"):return "MIXED_CAPABILITY_PROVENANCE"
        if sub in ("abilityMeta","attackMeta"):return "FACTUAL_CANDIDATE"
    return "MIXED_REVIEW_REQUIRED"
def owner(k):
    return {"FACTUAL_CANDIDATE":"CORE_TARGET_REVIEW_REQUIRED","EVIDENCE_REGISTRY":"CORE_TARGET_AND_FROZEN_LOCAL_PROVENANCE","MIXED_FORMULA_DEFINITION":"CORE_DEFINITION_LAB_EXECUTION_SPLIT","IDENTITY":"SHARED_CONTRACT_DISTINCT_IDENTITIES"}.get(k,"REVIEW_FIELD_SEMANTICS_KEEP_LAB_COMPATIBILITY")
def inv(a,b,c):
    aa,bb,cc=map(lambda x:dict(atom(x)),(a,b,c))
    rows=[]
    for p in sorted(set(aa)|set(bb)|set(cc)):
        x,y,z=(q.get(p,MISSING) for q in (aa,bb,cc));k=kind(p)
        rows.append({"path":pointer(p),"section":p[0],"kind":k,"target_owner":owner(k),
            "r2_to_initial":compare(x,y),"initial_to_runtime":compare(y,z),"r2_to_runtime":compare(x,z),
            "current_authority":"PINNED_R2_AND_LAB_LEGACY_RUNTIME_UNCHANGED","activation_allowed":False})
    return rows
def slug(s):return re.sub(r"[^a-z0-9]+","-",unicodedata.normalize("NFKD",s).encode("ascii","ignore").decode().lower()).strip("-")
def index(names):
    z=collections.defaultdict(list)
    for n in names:z[slug(n)].append(n)
    return z
def resolve(z,s):return z[s][0] if len(z[s])==1 else None
def get(x,*p):
    for k in p:
        if not isinstance(x,dict) or k not in x:return MISSING
        x=x[k]
    return x
# Explicit unit-aware candidates only; no fuzzy name matching or patch inheritance.
STAT={
"stats.base_attack_damage":("ad",0,"damage"),"stats.base_health":("hp",0,"health"),
"stats.base_armor":("armor",0,"armor"),"stats.base_magic_resistance":("mr",0,"magic_resistance"),
"stats.armor_growth":("armor",1,"armor_per_level"),"stats.health_growth":("hp",1,"health_per_level"),
"stats.magic_resistance_growth":("mr",1,"magic_resistance_per_level"),
"stats.health_regen_growth":("hpRegen",1,"health_regen_per_level"),
"stats.base_movement_speed":("ms",None,"movement_speed")}
AS={"stats.base_attack_speed":("base","attacks_per_second"),"stats.attack_speed_ratio":("ratio","attacks_per_second"),"stats.base_bonus_attack_speed":("bonus","ratio"),"stats.attack_speed_growth":("growth","ratio_per_level")}
ITEM={"price":("gold","gold",1),"stats.attack_damage":("ad","damage",1),"stats.ability_power":("ap","ability_power",1),"stats.health":("hp","health",1),"stats.attack_speed_bonus":("as","ratio",100),"stats.lifesteal":("lifesteal","ratio",100),"stats.critical_chance":("crit","ratio",100),"stats.tenacity":("tenacity","ratio",100)}
ECON={"starting_gold":("startGold","gold"),"passive_gold_rate":("passiveRate","gold_per_second"),"conservation.gold":("conservation","gold"),"conservation.gold_when_behind":("conservationBehind","gold"),"conservation.stack_interval":("ecoInterval","seconds"),"conservation.max_stacks":("ecoCap","stacks")}
def candidate(domain,field):
    if domain=="champion" and field in STAT:return "stats base/growth pair; exact unit"
    if domain=="champion" and field in AS:return "combat.attackSpeed; exact unit"
    if domain=="item" and field in ITEM:return "items.gold/stats; explicit unit scaling"
    if domain=="ability" and field in ("cooldown.by_rank","cooldown","cost.by_rank"):return "abilities by champion and slot; shape and unit checks"
    if domain=="mechanic" and field=="attack_speed.cap":return "combat.asFormula.cap"
    if domain=="economy" and field in ECON:return "economy1043; mixed model review"
    return None
def link_claim(r,data):
    dom,field,entity=r["domain"],r["field"],r["entity_id"].split(":",1)[-1]
    note=candidate(dom,field)
    result={"claim_id":r["id"],"entity_id":r["entity_id"],"field":field,"domain":dom,
       "scope":{k:r[k] for k in ("patch","region","mode","unit")},"mapping":"UNREVIEWED_SEMANTIC_MAPPING" if note is None else "ENTITY_OR_VALUE_UNAVAILABLE",
       "path":None,"comparison":"NOT_COMPARED","scope_equivalence":"NOT_ESTABLISHED","canonical_value":None,"activation_allowed":False}
    if not note:return result
    path=None;v=MISSING;expected=None;scale=1
    names=index(data.get("stats",{}));items=index(data.get("items",{}))
    if dom=="champion":
        n=resolve(names,entity)
        if n and field in STAT:
            key,i,expected=STAT[field];path=("stats",n,key);v=get(data,*path)
            if i is not None:
                v=v[i] if isinstance(v,list) and len(v)>i else MISSING;path+= (i,)
        elif n and field in AS:
            key,expected=AS[field];path=("combat","attackSpeed",n,key);v=get(data,*path)
    elif dom=="item":
        n=resolve(items,entity)
        if n:
            key,expected,scale=ITEM[field];path=("items",n,"gold") if key=="gold" else ("items",n,"stats",key);v=get(data,*path)
    elif dom=="ability":
        parts=entity.rsplit("-",1)
        if len(parts)==2:
            n=resolve(names,parts[0]);slot=parts[1].upper()
            if n:
                a=[x for x in data.get("abilities",{}).get(n,[]) if x.get("slot")==slot]
                if len(a)==1:
                    key="cost" if field=="cost.by_rank" else "cd";path=("abilities",n,slot,key);v=a[0].get(key,MISSING)
                    expected="resource" if key=="cost" else "seconds"
                    if key=="cost":
                        # Different resource types and untyped claim resource cannot safely compare.
                        result["mapping"]="RESOURCE_TYPE_REVIEW_REQUIRED";result["path"]=pointer(path);return result
                    if field=="cooldown" and isinstance(v,list):
                        if len(v)==1:v=v[0]
                        else:v=MISSING
    elif dom=="mechanic" and entity=="attack-speed":
        expected="attacks_per_second";path=("combat","asFormula","cap");v=get(data,*path)
    elif dom=="economy":
        key,expected=ECON[field];path=("economy1043",key)
        result["mapping"]="MIXED_MODEL_REVIEW_REQUIRED";result["path"]=pointer(path);return result
    if path is None:return result
    result["path"]=pointer(path)
    if v is MISSING or v is None or r["value"] is None:return result
    if r["unit"]!=expected:
        result["mapping"]="UNIT_REVIEW_REQUIRED";return result
    target=r["value"]
    if scale!=1:
        if not isinstance(target,(int,float)) or isinstance(target,bool):
            result["mapping"]="SHAPE_REVIEW_REQUIRED";return result
        target=target*scale
    if isinstance(target,list)!=isinstance(v,list) or isinstance(v,dict) or isinstance(target,dict):
        result["mapping"]="SHAPE_REVIEW_REQUIRED";return result
    result["mapping"]="EXPLICIT_CANDIDATE_LINK"
    result["comparison"]="NUMERIC_AGREEMENT" if same(target,v) else "NUMERIC_DIFFERENCE"
    return result
def knowledge_links(p,k):
    out=[]
    for c in k["champions"]:
        n=c["name"]
        a={x["slot"]:x for x in p["abilities"].get(n,[])}
        for s in c["abilities"]:
            slot=s["slot"];b=a.get(slot,{})
            for kf,pf in [("name","name"),("cooldown","cd"),("cost","cost")]:
                v=s.get(kf,MISSING)
                if isinstance(v,dict) and kf!="name":v=v.get("value",MISSING)
                w=b.get(pf,MISSING)
                out.append({"champion":n,"slot":slot,"knowledge_field":kf,"pack_field":pf,"comparison":compare(w,v),"target_owner":"CORE_TARGET_REVIEW_REQUIRED"})
            for kf,pf in [("range","range"),("cc","cc"),("duration","duration"),("note","note")]:
                v=s.get(kf,MISSING);v=v.get("value",MISSING) if isinstance(v,dict) else v
                w=get(p,"champion1045","abilityMeta",n,slot,pf)
                if w is MISSING and pf in ("range","cc"):w=b.get("range" if pf=="range" else "ccDuration",MISSING)
                out.append({"champion":n,"slot":slot,"knowledge_field":kf,"pack_field":"abilityMeta."+pf,"comparison":compare(w,v),"target_owner":"CORE_TARGET_REVIEW_REQUIRED"})
            # Compare formula components by slot, exact content multiset; not executable equivalence.
            want=[e for e in p.get("combat",{}).get("effects",{}).get(n,[]) if e.get("slot")==slot]
            have=s.get("scaling",{}).get("components",[])
            norm=lambda v:sorted(json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(",",":")) for x in v)
            out.append({"champion":n,"slot":slot,"knowledge_field":"scaling.components","pack_field":"combat.effects by slot","comparison":"SAME_EMPTY" if not want and not have else "SAME" if norm(want)==norm(have) else "DIFFERENT","target_owner":"CORE_DEFINITION_LAB_EXECUTION_SPLIT"})
        out.append({"champion":n,"slot":None,"knowledge_field":"attackSpeed","pack_field":"combat.attackSpeed","comparison":compare(get(p,"combat","attackSpeed",n),c.get("attackSpeed",MISSING)),"target_owner":"CORE_TARGET_REVIEW_REQUIRED"})
    return out
def knowledge_inventory(k):
    # Stable entity/slot keys rather than array offsets for all champion knowledge fields.
    z={a:b for a,b in k.items() if a!="champions"}
    z["champions"]={c["name"]:{**c,"abilities":{a["slot"]:a for a in c["abilities"]}} for c in k["champions"]}
    result=[]
    for p,v in atom(z):
        if p[0]=="coverage":kind="DERIVED_COVERAGE"
        elif p[0]=="sources" or any(x in ("source","metaSource","status","note") for x in p):kind="PROVENANCE_OR_ANNOTATION"
        elif any(x in ("execution","adapter","adapters") for x in p):kind="LAB_CAPABILITY"
        elif "scaling" in p or p[0]=="rotation":kind="MIXED_FORMULA_OR_TIMING"
        elif p[0] in ("version","revision","patch"):kind="IDENTITY"
        else:kind="FACTUAL_CANDIDATE"
        result.append({"path":pointer(p),"kind":kind,"target_owner":"LAB" if kind=="LAB_CAPABILITY" else "REVIEW_CORE_FACTS_LAB_DERIVED_BOUNDARY","null":v is None})
    return result
def source_inventory(p,k,runtime):
    q=read("laboratory/quality/sources.json")["canonical_sources"]
    r=read("core/sources/registry.json")["sources"]
    urls=collections.defaultdict(list)
    for id,v in p["sources"].items():urls[v.get("url")].append(id)
    links=[{"core_id":v["id"],"lab_ids":urls.get(v.get("url"),[]),"method":"EXACT_URL_ONLY_NOT_RIGHTS_OR_UPSTREAM_EQUIVALENCE"} for v in r]
    return {"pack_sources":len(p["sources"]),"knowledge_sources":len(k["sources"]),"quality_sources":len(q),"runtime_sources":len(runtime["sources"]),"pack_knowledge_exact":p["sources"]==k["sources"],"pack_quality_exact":p["sources"]==q,"core_registry_count":len(r),"core_exact_url_links":sum(bool(x["lab_ids"]) for x in links),"links":links}
def static_inventory():
    rows=[]
    for f in sorted((LAB/"dev").glob("*.js")):
        for i,l in enumerate(f.read_text().splitlines(),1):
            for m in re.finditer(r"\bfunction\s+([A-Za-z_$][\w$]*)\s*\(",l):
                rows.append({"file":str(f.relative_to(ROOT)),"line":i,"symbol":m[1],"kind":"EXECUTION_OR_HELPER_REVIEW"})
            if re.search(r"\b(?:db|FOUNDATION|KDB)\.(?:stats|abilities|combat|items|runes|sources|champion1045|economy1043|mechanisms1044)\b",l) and re.search(r"\bObject\.assign\b|(?:\+=|(?<![=!<>])=(?!=))|\.push\(",l):
                rows.append({"file":str(f.relative_to(ROOT)),"line":i,"symbol":None,"kind":"POTENTIAL_DATA_WRITE_REVIEW"})
            m=re.search(r"^\s*install\w*\(FOUNDATION\)",l)
            if m:rows.append({"file":str(f.relative_to(ROOT)),"line":i,"symbol":m[0].strip().split("(")[0],"kind":"OBSERVED_INSTALL_CALL_SITE"})
    # lexical candidate inventory, not AST or full call graph.
    return rows
def copies():
    tree=git("ls-tree","-r","-l",BASE,"core","laboratory").decode().splitlines()
    groups=collections.defaultdict(list)
    for l in tree:
        meta,path=l.split("\t",1);mode,typ,blob,size=meta.split()
        if typ=="blob":groups[blob].append({"path":path,"bytes":int(size)})
    return [{"blob":b,"members":rs,"logical_extra_bytes":rs[0]["bytes"]*(len(rs)-1),"disposition":"RETAIN_REVIEW_ROLE_NO_DELETION"} for b,rs in groups.items() if len(rs)>1]
def checks():
    require(compare(MISSING,None)=="RIGHT_ONLY","absence vs null")
    require(compare(MISSING,MISSING)=="BOTH_ABSENT","absent on both sides")
    require(compare([0],[False])=="DIFFERENT","nested boolean vs zero")
    require(compare(0,False)=="DIFFERENT","boolean vs zero")
    require(compare(None,None)=="SAME_NULL","unknown")
    require(resolve(index(["a-b","a b"]),"a-b") is None,"ambiguous slug")
    require(pointer(("a/b","~"))=="/a~1b/~0","pointer escaping")
    require(len(inv({"stats":{"a":0}},{"stats":{"a":None}},{"stats":{"a":0}}))==1,"atom coverage")
    r={"id":"synthetic","entity_id":"item:test","field":"stats.attack_speed_bonus","domain":"item","patch":"x","region":"x","mode":"x","unit":"ratio","value":0.3}
    d={"stats":{},"items":{"test":{"stats":{"as":30}}}}
    z=link_claim(r,d);require(z["comparison"]=="NUMERIC_AGREEMENT" and z["scope_equivalence"]=="NOT_ESTABLISHED" and not z["activation_allowed"],"numeric cannot activate")
    require(link_claim({**r,"unit":"percent"},d)["mapping"]=="UNIT_REVIEW_REQUIRED","unit guard")
    require(link_claim(r,{"stats":{},"items":{"test":{"stats":{"as":None}}}})["comparison"]=="NOT_COMPARED","null guard")
    require(link_claim({**r,"entity_id":"item:no-match"},d)["path"] is None,"entity guard")
    return 12
def main():
    n=checks()
    p,k=read(PACK),read(KNOW);ledger=read("core/knowledge/research.json")["records"];fields=read("core/knowledge/fields.json")["domains"]
    initial=json.loads(re.search(r"^const FOUNDATION = (\{[^\r\n]*\});$", (LAB/"dev/engine_part2.js").read_text(),re.M)[1])
    pins=read("laboratory/quality/pins.json")["sha256"]
    require(len(pins)==6 and all(sha((LAB/f).read_bytes())==h for f,h in pins.items()),"pins")
    require(sha(HTML.read_bytes())=="2c347d7a22e2440bebba6f6349834ee1d0abed37b4a5881b941472d9195a5b36","HTML baseline")
    with tempfile.TemporaryDirectory() as t:
        file=Path(t)/"standalone.html";file.write_bytes(HTML.read_bytes())
        with sync_playwright() as pw:
            browser=pw.chromium.launch(args=["--no-sandbox"])
            ctx=browser.new_context(offline=True,service_workers="block")
            page=ctx.new_page();requests=[];errors=[]
            page.on("request",lambda r:requests.append(r.url) if r.url.startswith(("http:","https:","ws:","wss:")) else None)
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(file.as_uri(),wait_until="load")
            observed=page.evaluate("""()=>({data:JSON.stringify(FOUNDATION),alias:KDB===FOUNDATION,frozen:Object.isFrozen(FOUNDATION),identity:LAB_IDENTITY,nimbus:RUNE_LAYOUT.provisional['Nimbus Cloak']})""")
            require(observed["alias"] and observed["frozen"] and not requests and not errors,"runtime snapshot")
            browser.close()
    runtime=json.loads(observed.pop("data"))
    rows=inv(p,initial,runtime);save("structured_path_matrix.json",rows)
    groups={}
    for row in rows:
        a=groups.setdefault(row["section"],{"paths":0,"r2_to_initial":{},"initial_to_runtime":{},"r2_to_runtime":{}})
        a["paths"]+=1
        for key in ("r2_to_initial","initial_to_runtime","r2_to_runtime"):
            v=row[key];a[key][v]=a[key].get(v,0)+1
    claimrows=[{"initial":link_claim(r,initial),"runtime":link_claim(r,runtime),"r2":link_claim(r,p)} for r in ledger]
    save("claim_crosswalk.json",claimrows)
    vocab=[]
    for d,fs in fields.items():
        for f in fs:
            subset=[x["runtime"] for x in claimrows if x["runtime"]["domain"]==d and x["runtime"]["field"]==f]
            vocab.append({"domain":d,"field":f,"type_unit":fs[f],"target_owner":"CORE_TARGET_DEFINITION_OR_REFERENCE","lab_mapping":candidate(d,f),"status":"MAPPING_CANDIDATE" if candidate(d,f) else "UNREVIEWED_OR_NON_SIMULATION","claim_count":len(subset),"candidate_links":sum(x["mapping"]=="EXPLICIT_CANDIDATE_LINK" for x in subset)})
    save("core_field_ownership.json",vocab)
    for row in vocab:emit("FIELD",row)
    kl=knowledge_links(p,k);save("r2_knowledge_crosswalk.json",kl)
    ki=knowledge_inventory(k);save("r2_knowledge_path_matrix.json",ki)
    si=source_inventory(p,k,runtime);save("source_crosswalk.json",si)
    code=static_inventory();save("source_candidates.json",code)
    dup=copies();save("intentional_copy_inventory.json",dup)
    r06=read("docs/audit/round06_execution_evidence.json")["projection"]
    sections={}
    for key in ("sources","stats","abilities","items","runes","combat"):
        a,b=p[key],initial[key]
        sections[key]={"embedded":len(b),"pinned":len(a),"changed_shared":sum(not same(a[x],b[x]) for x in a.keys()&b.keys()),"pinned_only":len(a.keys()-b.keys())}
    require(sections==r06["sections"],"Round06 structural profile differs")
    require(git("rev-parse",BASE+":laboratory/dev/engine_part2.js").decode().strip()==r06["original_engine_blob"],"Round06 source blob")
    require(len(vocab)==242 and len(claimrows)==458 and len({x["path"] for x in rows})==len(rows),"matrix completeness")
    require(len(k["champions"])==143 and sum(len(c["abilities"]) for c in k["champions"])==715,"knowledge scope")
    require(all(not x["runtime"]["activation_allowed"] for x in claimrows),"activation")
    original=git("ls-tree","-r",BASE).decode().splitlines();new=dict((x.split("\t",1)[1],x.split("\t",1)[0]) for x in git("ls-tree","-r","HEAD").decode().splitlines())
    require(all(new.get(x.split("\t",1)[1])==x.split("\t",1)[0] for x in original),"protected blobs")
    summary={"schema":1,"baseline":BASE,"tested_commit":git("rev-parse","HEAD").decode().strip(),"protected_blobs":len(original),"pins":len(pins),"negative_and_unit_controls":n,"runtime":{"offline":True,"http_requests":0,"page_errors":0,**observed},"structural_paths":len(rows),"groups":groups,
       "transitions":{key:dict(collections.Counter(x[key] for x in rows)) for key in ("r2_to_initial","initial_to_runtime","r2_to_runtime")},
       "vocabulary":len(vocab),"mapped_vocabulary_candidates":sum(x["lab_mapping"] is not None for x in vocab),
       "claims":len(claimrows),"claim_mapping":{s:dict(collections.Counter(x[s]["mapping"] for x in claimrows)) for s in ("initial","runtime","r2")},
       "claim_comparison":{s:dict(collections.Counter(x[s]["comparison"] for x in claimrows)) for s in ("initial","runtime","r2")},
       "exact_global_ranked":sum(r["patch"]=="7.3g" and r["region"]=="global" and r["mode"]=="ranked" for r in ledger),
       "knowledge_paths":len(ki),"knowledge_path_kinds":dict(collections.Counter(x["kind"] for x in ki)),
       "knowledge_links":len(kl),"knowledge_comparisons":dict(collections.Counter(x["comparison"] for x in kl)),
       "knowledge_by_field":{f:dict(collections.Counter(x["comparison"] for x in kl if x["knowledge_field"]==f)) for f in sorted({x["knowledge_field"] for x in kl})},
       "sources":{k:v for k,v in si.items() if k!="links"},"code_candidates":dict(collections.Counter(x["kind"] for x in code)),
       "duplicate_blob_groups":len(dup),"duplicate_logical_bytes":sum(x["logical_extra_bytes"] for x in dup),
       "round06_profile_exact":True,"round06_projection":{k:r06[k] for k in ("raw_engine_bytes","template_bytes","overlay_bytes","delta_bytes","original_engine_blob")},
       "activation_allowed":False,"release":"BLOCKED"}
    save("summary.json",summary);emit("SUMMARY",summary)
if __name__=="__main__":main()
