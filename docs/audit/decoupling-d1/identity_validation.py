"""D1 slice 03: runtime identity, detached validation, mixed ownership review.
All fixtures in process only, metadata output; no installation bypass or activation.
"""
import collections,json,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
from characterize import LAB, OUT, HTMLS, patch_html, need, protected, read, write, git, same, atom, pointer
PROBE=r"""()=> {
 const before=JSON.stringify(FOUNDATION), identity=FOUNDATION, stats=FOUNDATION.stats;
 const deepFrozen=(x,seen=new WeakSet())=>{
   if(!x||typeof x!=='object'||seen.has(x))return true;
   seen.add(x);return Object.isFrozen(x)&&Object.values(x).every(v=>deepFrozen(v,seen));
 };
 const clone=()=>JSON.parse(before), out={};
 function validate(name,edit,inspect){
   const x=clone();edit(x);
   try{const y=validateFoundation(x);out[name]={accepted:true,same_input:y===x,...(inspect?inspect(y,x):{})};}
   catch(e){out[name]={accepted:false};}
 }
 validate('bundled_clone',()=>{});
 validate('wrong_patch',x=>{x.targetPatch='synthetic-invalid';});
 validate('missing_required_champion',x=>{delete x.stats['Master Yi'];});
 validate('custom_detached',x=>{x.sourceVersion='d1-synthetic';x.stats['Master Yi'].hp[0]+=1;},(y,x)=>({custom_retained:y.sourceVersion==='d1-synthetic'&&y.stats['Master Yi'].hp[0]===x.stats['Master Yi'].hp[0]}));
 validate('alias_spelling',x=>{for(const k of ['stats','abilities']){x[k]["K'Sante"]=x[k]["K'Santé"];delete x[k]["K'Santé"];}},y=>({stat_alias:y.stats["K'Sante"]===y.stats["K'Santé"],ability_alias:y.abilities["K'Sante"]===y.abilities["K'Santé"]}));
 const checkpoints=globalThis.__d1IdentityTrace||null;
 return {alias:KDB===FOUNDATION,root_identity:identity===FOUNDATION,stats_identity:stats===FOUNDATION.stats,
   deep_frozen:deepFrozen(FOUNDATION),economy_alias:FOUNDATION.economy1043===ECON1043,
   mechanisms_alias:FOUNDATION.mechanisms1044===MECH1044,
   unchanged:before===JSON.stringify(FOUNDATION),validation:out,checkpoints,
   serialized:before,identity:LAB_IDENTITY};
}"""
def instrument(s):
    s=patch_html(s)
    marker="globalThis.__riftD1=[];"
    need(s.count(marker)==1,"identity setup")
    setup="""globalThis.__d1IdentityTrace=[];globalThis.__d1Root=FOUNDATION;globalThis.__d1Sections=Object.fromEntries(Object.entries(FOUNDATION).filter(([k,v])=>v&&typeof v==='object'));"""
    s=s.replace(marker,marker+setup,1)
    push="globalThis.__riftD1.push(["
    probe="""globalThis.__d1IdentityTrace.push({root:FOUNDATION===globalThis.__d1Root,alias:KDB===FOUNDATION,original_sections_retained:Object.keys(globalThis.__d1Sections).filter(k=>FOUNDATION[k]===globalThis.__d1Sections[k]).sort(),frozen:Object.isFrozen(FOUNDATION),economy_bound:typeof ECON1043!=='undefined' && FOUNDATION.economy1043===ECON1043,mechanisms_bound:typeof MECH1044!=='undefined' && FOUNDATION.mechanisms1044===MECH1044});"""
    # typeof lexical variables in TDZ throws; only read the aliases once assigned.
    probe=probe.replace("typeof ECON1043!=='undefined' && FOUNDATION.economy1043===ECON1043","Object.hasOwn(FOUNDATION,'economy1043') && FOUNDATION.economy1043===ECON1043").replace("typeof MECH1044!=='undefined' && FOUNDATION.mechanisms1044===MECH1044","Object.hasOwn(FOUNDATION,'mechanisms1044') && FOUNDATION.mechanisms1044===MECH1044")
    need(s.count(push)==16,"checkpoint count")
    return s.replace(push,probe+push)
def run(browser,file,compat):
    ctx=browser.new_context(offline=True,service_workers="block")
    page=ctx.new_page();errors=[];requests=[]
    page.on("pageerror",lambda e:errors.append(1))
    page.on("request",lambda r:requests.append(1) if r.url.startswith(("http:","https:","ws:","wss:")) else None)
    page.goto(file.as_uri(),wait_until="load")
    report=page.evaluate(PROBE)
    if compat:
        report["ui_lock"]=page.evaluate("""()=>{const before=JSON.stringify(FOUNDATION),a=FOUNDATION;const results={};for(const action of ['import','reset']){const b=document.createElement('button');b.dataset.kbAct=action;document.body.appendChild(b);b.click();b.remove();results[action]=kbMessage==='Canonical Core R2 is read-only in Laboratory.'&&a===KDB&&before===JSON.stringify(FOUNDATION);}return results;}""")
    else:
        report["ui_lock"]={"import_reset_controls":page.locator('[data-kb-act="import"],[data-kb-act="reset"]').count()}
    ctx.close()
    need(not errors and not requests,"runtime errors/network")
    need(all(report[k] for k in ("alias","root_identity","stats_identity","deep_frozen","economy_alias","mechanisms_alias","unchanged")),"identity invariant")
    need(not report["validation"]["wrong_patch"]["accepted"] and not report["validation"]["missing_required_champion"]["accepted"],"negative validation")
    if compat:need(all(report["ui_lock"].values()),"legacy UI lock")
    return report
def mixed_ownership(pack):
    # Explicit first-level field policy: factual candidates are not verified gameplay facts.
    econ={"version":"IDENTITY","patch":"IDENTITY","profiles":"LAB_SCENARIO_ASSUMPTION","assumptions":"LAB_MODEL_LIMITATION","sources":"LOCAL_PROVENANCE",
          "startGold":"FACTUAL_RULE_CANDIDATE","passiveStart":"FACTUAL_RULE_CANDIDATE","passiveRate":"FACTUAL_RULE_CANDIDATE",
          "questGate":"FACTUAL_RULE_CANDIDATE","tributeGold":"FACTUAL_RULE_CANDIDATE","tributeInterval":"FACTUAL_RULE_CANDIDATE","tributeCap":"FACTUAL_RULE_CANDIDATE",
          "soulGold":"FACTUAL_RULE_CANDIDATE","soulInterval":"FACTUAL_RULE_CANDIDATE","conservation":"FACTUAL_RULE_CANDIDATE",
          "conservationBehind":"FACTUAL_RULE_CANDIDATE","ecoInterval":"FACTUAL_RULE_CANDIDATE","ecoLateInterval":"FACTUAL_RULE_CANDIDATE",
          "ecoCap":"FACTUAL_RULE_CANDIDATE","ecoTier3":"FACTUAL_RULE_CANDIDATE","ecoLateGold":"FACTUAL_RULE_CANDIDATE"}
    mech={"version":"IDENTITY","patch":"IDENTITY","step":"LAB_EXECUTION_POLICY","sources":"LOCAL_PROVENANCE","items":"MIXED_TEXT_RULE_REVIEW","runes":"MIXED_TEXT_RULE_REVIEW","assumptions":"LAB_MODEL_LIMITATION"}
    rows=[]
    for section,policy in (("economy1043",econ),("mechanisms1044",mech)):
        need(set(policy)==set(pack[section]),"unclassified field")
        for p,v in atom(pack[section],(section,)):
            k=policy[p[1]]
            rows.append({"path":pointer(p),"kind":k,"current_authority":"PINNED_R2_UNCHANGED","target_owner":"LAB" if k.startswith("LAB_") else "REVIEW_REQUIRED","scope_equivalence":"NOT_ESTABLISHED","activation_allowed":False})
    need(len(rows)==77,"mixed path count")
    return rows
def main():
    protected()
    reports=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(args=["--no-sandbox"])
        for i,name in enumerate(HTMLS):
            raw=LAB/name
            with tempfile.TemporaryDirectory() as t:
                f=Path(t)/"instrumented.html";f.write_text(instrument(raw.read_text()))
                normal=run(browser,raw,i==1);observed=run(browser,f,i==1)
            need(normal.pop("serialized")==observed.pop("serialized"),"serialized parity")
            need(normal["identity"]==observed["identity"] and normal["validation"]==observed["validation"] and normal["ui_lock"]==observed["ui_lock"],"instrumentation changed observable contract")
            trace=observed["checkpoints"]
            need(len(trace)==16 and all(x["root"] and x["alias"] for x in trace),"checkpoint alias")
            need(not trace[0]["frozen"] and trace[-1]["frozen"],"freeze phase")
            need(trace[-1]["economy_bound"] and trace[-1]["mechanisms_bound"],"mixed section alias")
            reports.append({"file":name,"normal":normal,"instrumented":observed})
        browser.close()
    need(reports[0]["instrumented"]["checkpoints"]==reports[1]["instrumented"]["checkpoints"],"primary/compat identity trace")
    pack=read("laboratory/core/Rift_Data_Pack_7_3g_v10_4_5_R2.json")
    rows=mixed_ownership(pack)
    write("mixed_section_ownership.json",rows);write("identity_validation.json",reports)
    summary={"tested_commit":git("rev-parse","HEAD").strip(),"checkpoints":16,"mixed_paths":len(rows),
     "mixed_kinds":dict(collections.Counter(x["kind"] for x in rows)),
     "identity_parity":True,"validation":{r["file"]:r["normal"]["validation"] for r in reports},
     "ui_lock":{r["file"]:r["normal"]["ui_lock"] for r in reports},
     "section_identity_changes":[{"checkpoint":i,"retained":x["original_sections_retained"]} for i,x in enumerate(reports[0]["instrumented"]["checkpoints"]) if i==0 or x["original_sections_retained"]!=reports[0]["instrumented"]["checkpoints"][i-1]["original_sections_retained"]],
     "activation_allowed":False,"release":"BLOCKED"}
    write("slice03_summary.json",summary);print("D1_RUNTIME "+json.dumps(summary,ensure_ascii=True))
if __name__=="__main__":main()
