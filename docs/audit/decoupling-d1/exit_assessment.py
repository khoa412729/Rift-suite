"""D1 Slice 05: bounded exit assessment, not canonical or release acceptance.
Consume fresh metadata from preceding CI steps; no raw values exported.
"""
import collections,json,re,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
from characterize import LAB, OUT, HTMLS, protected, need, read, write, git, patch_html, open_html, MISSING, get, compare
from ordered_contract import ordered, STAGES, COUNTS
HERE=Path(__file__).resolve().parent

def artifact(name):
    return json.loads((OUT/name).read_text())

def decode(p):
    return [x.replace("~1","/").replace("~0","~") for x in p[1:].split("/")] if p else []

def lookup(data,parts):
    for p in parts:
        if isinstance(data,dict) and p in data:data=data[p]
        elif isinstance(data,list) and p.isdecimal() and int(p)<len(data):data=data[int(p)]
        else:return MISSING
    return data

def early_review(browser,name,probe):
    raw=LAB/name
    html=raw.read_text();src=html[html.rfind("<script>")+8:html.rfind("</script>")]
    # Source location anchored to actual assembled script, not guessed line mapping.
    m=re.search(r"^const PROFILE101=.*?;$",src,re.M)
    need(m is not None,"PROFILE101 initializer not found")
    with tempfile.TemporaryDirectory() as t:
        f=Path(t)/"snap.html";f.write_text(patch_html(html))
        states=open_html(browser,f,True)["snapshots"]
    initial=json.loads(states[0][1]);final=json.loads(states[-1][1])
    rows=[]
    for row in probe["trace"]["accesses"]:
        phase,receiver,key,kind,site=row["key"]
        if phase!="initial-gap":continue
        line,offset=map(int,site.split(":"))
        # JS AST offsets are UTF-16 code units, not Python code points.
        pos=len(src.encode("utf-16-le")[:offset*2].decode("utf-16-le"))
        need(src.count("\n",0,pos)+1==line,"source offset")
        inside=m.start()<=pos<m.end()
        a=lookup(initial,decode(receiver)+[key]);b=lookup(final,decode(receiver)+[key])
        relation="DYNAMIC_KEY_REVIEW" if key=="<dynamic>" else compare(a,b)
        rows.append({"site":site,"receiver":receiver,"key":key,"kind":kind,"count":row["count"],
            "source_owner":"PROFILE101_INITIALIZER" if inside else "OTHER_INITIALIZER_REVIEW",
            "initial_to_final_property":relation,"disposition":"PRESERVE_INITIAL_SOURCE_AND_ORDER","activation_allowed":False})
    need(sum(r["count"] for r in rows)==112,"early count")
    # Recompute the exact tier branch for PROFILE101 against frozen data, compare
    # to the existing pre-installer cached tier. No writes and no actual bypass.
    ctx=browser.new_context(offline=True,service_workers="block");page=ctx.new_page()
    errors=[];requests=[]
    page.on("pageerror",lambda e:errors.append(1))
    page.on("request",lambda r:requests.append(1) if r.url.startswith(("http:","https:","ws:","wss:")) else None)
    page.goto(raw.as_uri(),wait_until="load")
    profile=page.evaluate("""()=>{const before=JSON.stringify(FOUNDATION);const changes=[];for(const n of NAMES){const old=PROFILE101[n]?.tier;const now=Object.hasOwn(SPEC10C,n)?'specific-partial':(FOUNDATION.combat?.effects?.[n]?.length?'effect-only':'mechanics-only');if(old!==now)changes.push({champion:n,initial_tier:old,final_recomputed_tier:now});}return {roster:NAMES.length,changed:changes,unchanged_runtime:before===JSON.stringify(FOUNDATION)};}""")
    ctx.close()
    need(not requests and not errors and profile["unchanged_runtime"],"profile counterfactual")
    owners=collections.Counter();relations=collections.Counter()
    for r in rows:owners[r["source_owner"]]+=r["count"];relations[r["initial_to_final_property"]]+=r["count"]
    return {"file":name,"early_rows":rows,"source_owner_counts":dict(owners),"property_relation_counts":dict(relations),
       "profile_counterfactual":profile,"early_access_count":112,
       "direct_final_r2":"NOT_AUTHORIZED","activation_allowed":False}

def register():
    fields=artifact("field_review_queue.json")
    claims=artifact("extended_claim_crosswalk.json")
    entities=artifact("entity_slot_component_crosswalk.json")
    source=artifact("claim_source_locator_crosswalk.json")
    formulas=read("docs/audit/DECOUPLING_D1_FORMULA_CANDIDATE_REVIEW.json")
    formula_rules=formulas["field_rules"]
    formula_claims={x["claim_id"]:x for x in formulas["rows"]}
    claim_by_field=collections.defaultdict(list)
    for r in claims:claim_by_field[(r["domain"],r["field"])].append(r)
    extra={"stats.heal_shield_power","stats.armor_penetration","stats.movement_speed_bonus"}
    rows=[]
    for r in fields:
        d,f=r["domain"],r["field"]
        if r["lab_mapping"]:status="D0_CANDIDATE_RETAIN"
        elif d=="item" and f in extra:status="CONDITIONAL_STAT_CANDIDATE_RETAIN"
        elif d=="ability" and f in formula_rules:status="FORMULA_VARIANT_CANDIDATE_RETAIN"
        elif r["review_queue"]=="KNOWLEDGE_CONTEXT_REVIEW":status="CONTEXT_RETAIN_NO_EXTRACTION"
        else:status="UNRESOLVED_RETAIN_NO_EXTRACTION"
        subset=claim_by_field[(d,f)]
        need(len(subset)==r["claim_count"],"claim count drift "+d+":"+f)
        rows.append({"field_id":d+":"+f,"domain":d,"field":f,"type_unit":r["type_unit"],
          "claim_count":len(subset),"disposition":status,"review_queue":r["review_queue"],
          "scope_equivalence":"NOT_ESTABLISHED","null_absent_policy":"DISTINCT_NO_DEFAULT",
          "extraction_allowed":False,"activation_allowed":False})
    need(len(rows)==242 and len({r["field_id"] for r in rows})==242,"field coverage")
    claim_entities={r["claim_id"]:r for r in entities["claim_entity_links"]}
    claim_sources={r["claim_id"]:r for r in source}
    fieldids={r["field_id"] for r in rows}
    claim_rows=[]
    for r in claims:
        cid=r["claim_id"];e=claim_entities[cid];s=claim_sources[cid]
        fieldid=r["domain"]+":"+r["field"];need(fieldid in fieldids,"field reference")
        claim_rows.append({"claim_id":cid,"entity_id":e["entity_id"],"field_id":fieldid,
           "entity_link":e["entity_link"],"scope":r["scope"],"mapping":r["mapping"],
           "formula_candidate_disposition":formula_claims.get(cid,{}).get("disposition"),
           "exact_locator_count":len(s["lab_exact_locator_ids"]),"source_id":s["core_source_id"],
           "scope_equivalence":"NOT_ESTABLISHED","rights_clearance":False,
           "disposition":"RETAIN_CURRENT_AUTHORITY_NO_EXTRACTION","activation_allowed":False})
    need(len(claim_rows)==458 and len({r["claim_id"] for r in claim_rows})==458,"claim coverage")
    trace=artifact("override_trace.json")[0]["path_transitions"]
    overrides=[]
    for i,r in enumerate(trace):
        need(r["site"] is not None,"unattributed change")
        overrides.append({"transition_id":i+1,"path":r["path"],"window":r["window"],"site":r["site"],
          "kind":r["kind"],"status":r["status"],"before_source_ids":r["before_source_ids"],
          "after_source_ids":r["after_source_ids"],"scope_equivalence":"NOT_ESTABLISHED",
          "disposition":"RETAIN_ORDERED_LEGACY_MATERIALIZATION","extraction_allowed":False})
    need(len(overrides)==2264,"transition coverage")
    return rows,claim_rows,overrides

def main():
    n,p=protected()
    probes=artifact("initialization_probe.json")
    with sync_playwright() as pw:
        browser=pw.chromium.launch(args=["--no-sandbox"])
        early=[early_review(browser,name,probe) for name,probe in zip(HTMLS,probes)]
        browser.close()
    need(early[0]["source_owner_counts"]==early[1]["source_owner_counts"],"early source parity")
    need(early[0]["profile_counterfactual"]==early[1]["profile_counterfactual"],"profile parity")
    fields,claims,overrides=register()
    write("early_access_review.json",early)
    write("d1_field_disposition.json",fields)
    write("d1_claim_disposition.json",claims)
    write("d1_override_disposition.json",overrides)
    summary={"tested_commit":git("rev-parse","HEAD").strip(),"protected_blobs":n,"pins":p,
      "early_access":[{"file":r["file"],"source_owner_counts":r["source_owner_counts"],"property_relation_counts":r["property_relation_counts"],"profile_roster":r["profile_counterfactual"]["roster"],"profile_changes":r["profile_counterfactual"]["changed"]} for r in early],
      "fields":len(fields),"field_dispositions":dict(collections.Counter(r["disposition"] for r in fields)),
      "claims":len(claims),"override_transitions":len(overrides),"extraction_approved":0,
      "d1_disposition":"BOUNDED_REVIEW_REGISTER_COMPLETE_EXTRACTION_NOT_ACCEPTED",
      "d2_scope":"BYTE_IDENTICAL_R06_PROJECTION_REHEARSAL_ONLY_REQUIRES_SEPARATE_REGRESSION",
      "direct_final_r2":"BLOCKED","activation_allowed":False,"release":"BLOCKED"}
    write("slice05_summary.json",summary);print("D1_SLICE05 "+json.dumps(summary,ensure_ascii=True))
if __name__=="__main__":main()
