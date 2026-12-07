"""Debt checkpoint: independent old/new parity, source-aware candidate advice and fail-closed uncertainty."""
import json,sys,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
old,new=map(Path,sys.argv[1:3])
checks=[];errors=[];requests=[]
def ck(ok,label):
    assert ok,label
    checks.append(label)
shim='<script>Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});</script>'
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    pages=[]
    for f in (old,new):
        p=browser.new_page(viewport={'width':390,'height':844})
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
        p.set_content(f.read_text().replace('<head>','<head>'+shim,1))
        pages.append(p)
    a,p=pages
    ck(a.evaluate('INTELLIGENCE1C.profiles')==p.evaluate('INTELLIGENCE1C.profiles'),'all 2288 field values, claims, order and provenance exact')
    ck(a.evaluate('RESEARCH1C')==p.evaluate('RESEARCH1C'),'all research data exact')
    ck(p.evaluate("reviewedFieldNotes1c({n:'Galio',allyNames:[],enemyNames:['Galio']}).length")==0,'contradictory own identity abstains')
    # Test every authored list against independent scan in empty/single/mixed/reversed identity sets.
    result=p.evaluate("""()=>{const spec=RESEARCH1C.contextRules,lists=[...spec.loadout.map(x=>x.claims),...spec.multi.flatMap(x=>[x.own,x.ally,x.enemy])];let checks=0,errors=[];const byId=new Map(RESEARCH1C.claims.map(x=>[x.id,x]));for(const ids of lists){const names=ids.map(id=>byId.get(id).champion);const groups=[[],names,[...names].reverse(),...names.map(n=>[n]),names.filter((_,i)=>i%2===0),['Unknown',...names]];for(const group of groups){const known=new Set(group),want=ids.map(id=>byId.get(id)).filter(x=>known.has(x.champion));const got=contextClaimMatch1c(ids,known);checks++;if(JSON.stringify(got)!==JSON.stringify(want))errors.push({ids,group});}}return {checks,errors,lists:lists.length,claims:RESEARCH1C.claims.length,fields:NAMES.length*INTELLIGENCE1C.fields.length};}""")
    ck(not result['errors'],'indexed context exact membership and order for every authored list')
    # Preserve old rank comparisons, while making source-backed own guidance available before choosing.
    fixture=json.loads((Path(__file__).parent/'qa/decision_quality_holdout.json').read_text())
    rank="""x=>{const other=opp(x.side),picks={};for(const [r,n] of Object.entries(x.a))picks[x.side+(+r+1)]={n,r:+r};for(const [r,n] of Object.entries(x.e))picks[other+(+r+1)]={n,r:+r};S=validateState({...cp(DEFAULT),mode:'quick',side:x.side,role:x.r,depth:0,weight:x.weight,picks,pool:{},bans:[],onlyPool:false,plans:{}});reindex();const rows=draftCandidates106(S.picks,x.side+(x.r+1)),selected=rows.find(z=>z.n===x.subject);if(!selected)throw Error('illegal fixture');return {scores:rows.map(z=>[z.n,z.rawScore,z.groups,z.parts]),html:pickExplanation106(selected)};}"""
    claims=p.evaluate('RESEARCH1C.claims')
    for case in fixture['cases']:
        if case['id'] not in ('H02','H04','H05'):continue
        own=[x for x in claims if x['champion']==case['subject'] and x.get('decisionAdvice') and x['level']=='E3']
        ck(bool(own),case['id']+' own reviewed evidence present')
        for side in ('B','R'):
            for weight in (0,30):
                for mode in ('control','test'):
                    ctx=case[mode];data={'side':side,'weight':weight,'r':case['role'],'a':ctx['allies'],'e':ctx['enemies'],'subject':case['subject']}
                    pre,post=[page.evaluate(rank,data) for page in (a,p)]
                    label=f"{case['id']} {side} {weight} {mode}"
                    ck(pre['scores']==post['scores'],label+' exact full candidate order and score components')
                    ck('data-candidate-field1c' in post['html'] and all(x['decisionAdvice']['own'] in post['html'] and x['source']['url'] in post['html'] for x in own),label+' own mechanic and provenance before pick')
    # Imported effect divergence: keep exact prior behavior and abstain on incompatible evidence.
    outcome=p.evaluate("""()=>{const c={n:'Garen',enemyNames:['Aatrox'],allyNames:[]},b={items:['Mortal Reminder'],minor:[]};const original=KDB;try{const before=contextWindows1c(c,b);KDB={...original,items:{...original.items,'Mortal Reminder':{...original.items['Mortal Reminder'],effect:'synthetic divergence'}}};const after=contextWindows1c(c,b);return before.some(z=>z.asset==='Mortal Reminder')&&!after.some(z=>z.asset==='Mortal Reminder');}finally{KDB=original;}}""")
    ck(outcome,'changed imported item effect abstains without mutating protected foundation')
    ck(not errors and not requests,'offline no page errors')
    browser.close()
report={'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'baselineSha256':hashlib.sha256(old.read_bytes()).hexdigest(),'checks':len(checks)+result['checks'],'assertions':checks,'contextIndexControls':result['checks'],'authoredLists':result['lists'],'legacyProfileClaimInspections':result['claims']*result['fields'],'indexedProfileClaimInspections':result['claims'],'profileLookups':result['fields'],'scope':'Operation counts, not measured latency; score parity, not empirical efficacy.','pageErrors':errors,'httpRequests':requests}
Path('/tmp/debt-consolidation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='assertions'},ensure_ascii=False))
