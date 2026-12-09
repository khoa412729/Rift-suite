"""Preview-specific smoke plus exact existing rank/decision/save parity.

Tests a separate candidate with real offline app execution, not client gameplay.
The existing QA comparator is used as an arithmetic oracle, not duplicated as
an alternative ranking engine.
"""
from pathlib import Path
import json, hashlib, tempfile
from qa_di_pilot import review_pair
from preview.build_preview import build

def run(browser,baseline,artifact_dir):
    baseline=Path(baseline)
    artifact_dir=Path(artifact_dir).resolve()
    out=artifact_dir/"Rift_Strategist_DI_preview.html"
    result=build(out)
    # Reproducibility of the independent preview build.
    with tempfile.TemporaryDirectory() as td:
        other=Path(td)/"preview.html"
        assert build(other)==result and other.read_bytes()==out.read_bytes()
    assert result["baselineSha256"]==hashlib.sha256(baseline.read_bytes()).hexdigest()
    assert result["previewSha256"]!=result["baselineSha256"]
    contexts=[];errors=[];requests=[]
    for file in (baseline,out):
        ctx=browser.new_context(offline=True,viewport={"width":390,"height":844})
        p=ctx.new_page()
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.on("request",lambda r:requests.append(r.url) if r.url.startswith(("http://","https://")) else None)
        p.goto(file.resolve().as_uri())
        contexts.append((ctx,p))
    a,b=(x[1] for x in contexts)
    state_js="""x=>{
      const picks={},other=opp(x.side);
      for(const [r,n] of Object.entries(x.allies))picks[x.side+(+r+1)]={n,r:+r};
      for(const [r,n] of Object.entries(x.enemies))picks[other+(+r+1)]={n,r:+r};
      const pool=x.onlyPool?x.pool:Object.fromEntries(x.pair.map(n=>[n,2]));
      S=validateState({...cp(DEFAULT),mode:'quick',side:x.side,role:x.role,depth:0,
        weight:x.weight,picks,bans:(x.bans||[]).map(n=>({n,s:other})),onlyPool:true,pool,tab:'draft'});
      reindex();render();
      const rows=stratRank();
      return {state:cp(S),rank:rows.map(z=>({n:z.n,raw:z.rawScore,parts:z.parts,
        groups:z.groups,fit:z.fit,meta:z.meta,reasons:z.reasons})),htmlError:document.querySelector('#app').innerText.includes('Lỗi hiển thị')};
    }"""
    fixture=json.loads((Path(__file__).parent/"qa/di_prematch_review.json").read_text())
    observed=[]
    for case in fixture["cases"]:
      for weight in (0,30,100):
        x={**case,"side":"B","weight":weight}
        orig=a.evaluate(state_js,x);candidate=b.evaluate(state_js,x)
        assert orig==candidate and not candidate["htmlError"],case["id"]
        rows=candidate["rank"]
        ranked=[z["n"] for z in rows]
        lookup={z["n"]:{**z,"rank":i+1} for i,z in enumerate(rows)}
        expected=review_pair(lookup,ranked,weight,fixture["groups"],bool(case["enemies"]))
        got=b.evaluate("()=>diPreviewPair(stratRank(),ns(S.picks,opp(S.side)),S.weight)")
        assert got["status"]==expected["disposition"] or (not ranked and got["status"]=="NONE")
        assert got["names"]==ranked[:2]
        card=b.locator("[data-di-preview]")
        assert a.locator("[data-di-preview]").count()==0
        assert card.count()==int(len(ranked)>1)
        if len(ranked)>1:
            card.locator("summary").click()
            assert card.evaluate("x=>x.open")
            assert card.locator("[data-di-preview-option]").count()==2
            assert "chưa xác thực client" in card.inner_text()
            assert b.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1")
            card.locator("summary").click()
        if expected["envelope"] and case["enemies"]:
            assert abs(got["lower"]-expected["envelope"]["lower"])<1e-7
            assert abs(got["upper"]-expected["envelope"]["upper"])<1e-7
        observed.append({"case":case["id"],"weight":weight,"rank":ranked,"status":got["status"]})
    # Picked state, actual decision and briefing still exact; preview only affects Quick unpicked.
    picked_js="""()=>{const k=S.side+(S.role+1),n=stratRank()[0].n;
      S=validateState({...cp(S),picks:{...S.picks,[k]:{n,r:S.role}}});reindex();render();
      const d=stratDecision108();return {state:cp(S),brief:stratBrief(),order:d.order,plan:d.q};}"""
    x={**fixture["cases"][0],"side":"B","weight":30}
    a.evaluate(state_js,x);b.evaluate(state_js,x)
    assert a.evaluate(picked_js)==b.evaluate(picked_js)
    assert b.locator("[data-di-preview]").count()==0
    b.evaluate(state_js,{**next(c for c in fixture["cases"] if c["id"]=="K-denial"),"side":"B","weight":30})
    b.locator("[data-di-preview] summary").click()
    b.locator("[data-di-preview]").screenshot(path=str(artifact_dir/"DI_preview_comparison.png"))

    # Full legal roster, not a fabricated two-option restriction.
    full=[]
    for cid in ("H02-test","H04-test","H05-test","K-denial","K-risk-only","G-empty","G-ban","B-pool","B-no-carry"):
        case=next(c for c in fixture["cases"] if c["id"]==("K-denial" if cid=="K-risk-only" else cid))
        if cid=="K-risk-only":case={**case,"id":cid,"enemies":{"0":"Jax","4":"Shen"}}
        x={**case,"side":"B","weight":30}
        unrestricted=state_js.replace("onlyPool:true,pool,","onlyPool:!!x.onlyPool,pool,")
        orig=a.evaluate(unrestricted,x);candidate=b.evaluate(unrestricted,x)
        assert orig==candidate and not candidate["htmlError"],cid
        actual=b.evaluate("""()=>{const k=S.side+(S.role+1),all=draftCandidates106(S.picks,k);
          return {all:all.map(x=>x.n),alternatives:diPreviewAlternatives(all,ns(S.picks,S.side),ns(S.picks,opp(S.side)),!!S.picks[S.side+'4'])};}""")
        alt=actual["alternatives"];names=[z["n"] for z in alt]
        assert len(names)==len(set(names))
        for z in alt:
            assert z["rank"]>5 and actual["all"][z["rank"]-1]==z["n"]
            assert z["matched"]
        assert b.locator("[data-di-alternative]").count()==len(alt)
        assert not a.locator("[data-di-alternative]").count()
        if cid=="H02-test":assert "Galio" in names,cid
        if cid in ("H05-test","K-denial"):
            kog=next(z for z in alt if z["n"]=="Kog'Maw")
            assert any(z["id"]=="1c-context-specialist-retaliation" for z in kog["tradeoffs"])
        if cid in ("K-risk-only","G-empty","G-ban","B-pool","B-no-carry","H04-test"):assert not names,cid
        full.append({"case":cid,"rankTop5":actual["all"][:5],"alternatives":alt})
    # Test the new actual click path for a candidate not in the visible top five.
    x={**next(c for c in fixture["cases"] if c["id"]=="H02-test"),"side":"B","weight":30}
    b.evaluate(unrestricted,x)
    b.locator("[data-di-alternatives] summary").click()
    card=b.locator("[data-di-alternative='Galio']")
    assert card.count()==1 and card.is_visible()
    card.locator("button").click()
    assert b.evaluate("S.picks[S.side+(S.role+1)].n")== "Galio"
    assert b.locator("[data-di-alternatives]").count()==0
    b.evaluate(unrestricted,x)
    b.locator("[data-di-alternatives] summary").click()
    b.locator("[data-di-alternatives]").screenshot(path=str(artifact_dir/"DI_preview_alternative.png"))
    assert "DI INTERNAL PREVIEW" in b.locator("header").inner_text()
    assert not errors and not requests,(errors,requests)
    for ctx,_ in contexts:ctx.close()
    report={**result,"status":"PASS_INTERNAL_PREVIEW_ONLY","cases":len(observed),
            "rankParity":True,"pickedDecisionParity":True,"observed":observed,"fullRosterControls":full,
            "pageErrors":errors,"httpRequests":requests,"clientVerified":False,
            "scope":"Quick unpicked top-two review and contextual outside-top-five alternatives; no production rank or runtime change"}
    (artifact_dir/"DI_preview_receipt.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    return report
