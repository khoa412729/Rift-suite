"""Full roster coverage ledger; scoped field advice, never an efficacy certificate."""
import json,hashlib,sys,collections
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
f=Path(sys.argv[1]);prior=Path(sys.argv[2]);prior_claims=json.loads(prior.read_text())['claims']
claims=json.loads((root/'research/claims.json').read_text())['claims']
new=[x for x in claims if x.get('decisionAdvice')]
assert claims[:len(prior_claims)]==prior_claims,'historical claims mutated'
historical=json.loads(Path(sys.argv[3]).read_text())['claims']
assert len(historical)==161 and claims[:len(historical)]==historical,'verified batch D claims mutated'
assert len(prior_claims)==118 and len(historical[len(prior_claims):])==43
assert len([x for x in historical if x.get('decisionAdvice')])==115
assert len({x['champion'] for x in historical if x.get('decisionAdvice')})==115
by_champion=collections.defaultdict(list)
for x in new:by_champion[x['champion']].append(x)
assert not any(x['champion']=='Olaf' for x in new),'neutral own fixture must not have field advice'
checks=[];errors=[];requests=[]
def ck(ok,label):
    assert ok,label
    checks.append(label)
shim='<script>Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});</script>'
with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);p=b.new_page(viewport={'width':390,'height':844})
    p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
    p.set_content(f.read_text().replace('<head>','<head>'+shim,1))
    records=p.evaluate("""()=>NAMES.flatMap(n=>INTELLIGENCE1C.fields.map(field=>{const x=INTELLIGENCE1C.profiles[n].fields[field];return {champion:n,field,baseline:x.level,reviewed:x.claims.filter(y=>y.level==='E3').map(y=>y.id),inherited:x.claims.filter(y=>y.level==='E1').map(y=>y.id)}}))""")
    ck(len(records)==143*16 and len({(r['champion'],r['field']) for r in records})==len(records),'full matrix uniqueness')
    ck({x['baseline'] for x in records}=={'E0','E1'},'no wholesale evidence inflation')
    ck({i for r in records for i in r['reviewed']}=={x['id'] for x in claims if x['level']=='E3'},'every reviewed claim mapped to field')
    ck(len({r['champion'] for r in records if r['reviewed']})==143,'every champion has at least one scoped source review')
    for x in new:
        n=x['champion'];key=x['id']
        for side in ('own','ally','enemy'):
            ctx={'n':n if side=='own' else 'Olaf','allyNames':[n] if side=='ally' else [],'enemyNames':[n] if side=='enemy' else []}
            rows=p.evaluate('c=>reviewedFieldNotes1c(c)',ctx)
            ck([z['id'] for z in rows]==[z['id'] for z in by_champion[n]],key+' '+side+' exact membership')
            row=next(z for z in rows if z['id']==key)
            ck(row['side']==side and row['text']==x['decisionAdvice'][side],key+' '+side+' applicability')
            ck(row['rankEffect']=='none' and row['readiness']=='unknown' and row['sourceUrl']==x['source']['url'],key+' '+side+' scope')
        ck(p.evaluate("n=>reviewedFieldNotes1c({n:'Olaf',allyNames:[n,n],enemyNames:[n]}).length",n)==0,key+' ambiguous identity abstains')
    ck(p.evaluate("reviewedFieldNotes1c({n:'Unknown',allyNames:['Braum'],enemyNames:[]}).length")==0,'unknown own abstains')
    ck(p.evaluate("reviewedFieldNotes1c({n:'Olaf',allyNames:[],enemyNames:[]}).length")==0,'no unrelated notes')
    fixtures=[('Galio',2,{3:"Kog'Maw",4:'Braum'},{1:'Rammus',2:'Brand'}),('Draven',3,{4:'Pyke'},{2:'Twisted Fate',3:'Varus'}),('Ornn',0,{1:'Lillia'},{2:'Akali'}),('Akali',2,{}, {})]
    for side in ('B','R'):
        other='R' if side=='B' else 'B'
        for n,r,allies,enemies in fixtures:
            picks={side+str(r+1):{'n':n,'r':r}}
            picks.update({side+str(i+1):{'n':x,'r':i} for i,x in allies.items()})
            picks.update({other+str(i+1):{'n':x,'r':i} for i,x in enemies.items()})
            state={'mode':'quick','side':side,'role':r,'depth':0,'picks':picks}
            result=p.evaluate("""x=>{S=validateState({...cp(DEFAULT),...x});reindex();if(JSON.stringify(S.picks)!==JSON.stringify(x.picks))throw Error('fixture not retained');const d=stratDecision108();return {rows:reviewedFieldNotes1c(d.c),brief:stratBrief()}}""",state)
            expected={x['id'] for x in new if x['champion'] in [n,*allies.values(),*enemies.values()]}
            ck({x['id'] for x in result['rows']}==expected,side+' '+n+' exact known scope')
            ck(all(x['text'] in result['brief'] and x['sourceUrl'] in result['brief'] for x in result['rows']),side+' '+n+' briefing parity')
            texts=[]
            for tab in ('draft','build','play'):
                p.evaluate('(t)=>{S.tab=t;render()}',tab)
                el=p.locator('[data-reviewed-field1c]')
                ck(el.count()==1,side+' '+n+' '+tab+' one advice panel')
                texts.append(el.text_content())
            ck(texts[0]==texts[1]==texts[2],side+' '+n+' shared advice')
    # Every scoped field-advice champion is selected on both sides, in a catalog-supported role.
    # Cumulative coverage retains the actual selected cases from B and expands to A/C.
    # Derive roles from the frozen runtime, not manually guessed roles.
    for x in new:
        n=x['champion'];r=p.evaluate('n=>roles(n)[0]',n)
        ck(type(r)==int and 0<=r<5,n+' catalog-supported role')
        for side in ('B','R'):
            state={'mode':'quick','side':side,'role':r,'depth':0,'picks':{side+str(r+1):{'n':n,'r':r}}}
            result=p.evaluate("""x=>{S=validateState({...cp(DEFAULT),...x});reindex();const d=stratDecision108();return {n:d.c.n,rows:reviewedFieldNotes1c(d.c),brief:stratBrief(),items:d.b.items,valid:validateRunes(d.b.rune,d.b.minor)}}""",state)
            ck(result['n']==n and [z['id'] for z in result['rows']]==[z['id'] for z in by_champion[n]],side+' '+n+' own selected scope')
            ck(x['decisionAdvice']['own'] in result['brief'] and x['source']['url'] in result['brief'],side+' '+n+' export')
            ck(len(result['items'])==5 and result['valid'],side+' '+n+' legal loadout')
        # Actual selected views on Red; both sides have runtime/export coverage above.
        for tab in ('draft','build','play'):
            p.evaluate('(t)=>{S.tab=t;render()}',tab)
            el=p.locator('[data-reviewed-field1c]')
            ck(el.count()==1 and x['decisionAdvice']['own'] in el.text_content(),n+' '+tab+' actual reviewed guidance')
    # Synthetic QA-only second note: does not admit a knowledge claim or change the artifact.
    ck(p.evaluate("""()=>{const source=RESEARCH1C.claims.find(x=>x.champion==='Galio'&&x.decisionAdvice);const original=RESEARCH1C.claims.slice();const probe={...source,id:'qa-only-second-galio-note',field:'mobility'};try{RESEARCH1C.claims.push(probe);for(const side of ['own','ally','enemy']){const ctx={n:side==='own'?'Galio':'Olaf',allyNames:side==='ally'?['Galio']:[],enemyNames:side==='enemy'?['Galio']:[]};const rows=reviewedFieldNotes1c(ctx);if(rows.filter(x=>x.id===probe.id&&x.side===side).length!==1||!rows.some(x=>x.id===source.id))return false;}return reviewedFieldNotes1c({n:'Olaf',allyNames:['Galio'],enemyNames:['Galio']}).length===0;}finally{RESEARCH1C.claims.splice(0,RESEARCH1C.claims.length,...original)}}"""),'multiple notes retained in all three contexts and contradictory identity abstains')
    ck(not errors,'no page errors');ck(not requests,'offline');b.close()
fields={}
for r in records:
    d=fields.setdefault(r['field'],collections.Counter())
    d['cells']+=1;d[r['baseline']]+=1;d['withScopedReview']+=bool(r['reviewed']);d['noBaselineOrReview']+=r['baseline']=='E0' and not r['reviewed']
report={'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'scope':'Baseline cell completeness and scoped source reviews are separate. Review of one mechanic is not complete field verification or empirical validation.','checks':len(checks),'passed':checks,'champions':143,'cells':len(records),'claims':len(claims),'sourceReviewedClaims':sum(x['level']=='E3' for x in claims),'sourceReviewedChampions':len({x['champion'] for x in claims if x['level']=='E3'}),'cellsWithScopedReview':sum(bool(r['reviewed']) for r in records),'remainingNoBaselineOrReview':sum(r['baseline']=='E0' and not r['reviewed'] for r in records),'fields':fields,'records':records,'pageErrors':errors,'httpRequests':requests}
Path('/tmp/roster-completion.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k not in ('records','passed')},ensure_ascii=False))
