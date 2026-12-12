"""Scoped knowledge depth and specialist trade-off advice; original ranking expectations stay unchanged."""
import json,sys,hashlib,html
from pathlib import Path
from playwright.sync_api import sync_playwright
old,new=map(Path,sys.argv[1:3])
root=Path(__file__).resolve().parent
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
        p.set_content(f.read_text().replace('<head>','<head>'+shim,1));pages.append(p)
    a,p=pages
    pre=a.evaluate('RESEARCH1C');post=p.evaluate('RESEARCH1C')
    prior=pre['claims'];newclaims=post['claims'][len(prior):]
    ck(len(prior)==161 and post['claims'][:161]==prior,'historical claims exact')
    ck(len(newclaims)==118 and len({(x['champion'],x['field']) for x in newclaims})==118,'cumulative unique scoped fields')
    verified=json.loads(Path(sys.argv[3]).read_text())['claims']
    verified_rules=json.loads(Path(sys.argv[4]).read_text())['contextRules']
    ck(len(verified)==187 and post['claims'][:187]==verified,'verified batch E exact prefix')
    ck(len(post['claims'][187:226])==39,'batch F append count')
    verified_f=json.loads(Path(sys.argv[5]).read_text())['claims']
    verified_f_rules=json.loads(Path(sys.argv[6]).read_text())['contextRules']
    ck(len(verified_f)==226 and post['claims'][:226]==verified_f,'verified batch F exact prefix')
    ck(len(post['claims'][226:])==53,'batch G append count')
    ck(len(verified_f_rules['specialists'])==8 and post['contextRules']['specialists'][:8]==verified_f_rules['specialists'],'verified specialist F exact prefix')
    ck(len(verified_rules['specialists'])==4 and post['contextRules']['specialists'][:4]==verified_rules['specialists'],'previous specialist rules exact prefix')
    ck(len(post['contextRules']['specialists'])==12,'cumulative specialist count')
    for key in ('ontology','rules','reviewedPairs','mechanismPairs'):
        ck(pre[key]==post[key],key+' unchanged')
    ck({k:v for k,v in post['contextRules'].items() if k!='specialists'}==pre['contextRules'],'previous contextual rules exact')
    oldprofiles=a.evaluate('INTELLIGENCE1C.profiles');profiles=p.evaluate('INTELLIGENCE1C.profiles')
    for x in newclaims:
        n,f=x['champion'],x['field'];base=oldprofiles[n]['fields'][f];cur=profiles[n]['fields'][f]
        ck(base['level']=='E0' and not any(z['level']=='E3' for z in base['claims']),'actual former gap '+x['id'])
        ck(cur['level']=='E0' and cur['claims']==base['claims']+[x],'scoped review not baseline promotion '+x['id'])
    old_missing=sum(v['level']=='E0' and not any(x['level']=='E3' for x in v['claims']) for n in oldprofiles.values() for v in n['fields'].values())
    new_missing=sum(v['level']=='E0' and not any(x['level']=='E3' for x in v['claims']) for n in profiles.values() for v in n['fields'].values())
    ck(old_missing==749 and new_missing==631,'cumulative actual gaps addressed, not field-wide verified')
    for n,profile in profiles.items():
        for f,cell in profile['fields'].items():
            ck({k:v for k,v in cell.items() if k!='claims'}=={k:v for k,v in oldprofiles[n]['fields'][f].items() if k!='claims'},n+' '+f+' baseline exact')
    claims={x['id']:x for x in post['claims']}
    for spec in post['contextRules']['specialists']:
        own=claims[spec['own']]['champion']
        for cid in spec['enemy']:
            foe=claims[cid]['champion'];x={'n':own,'allyNames':[],'enemyNames':[foe]}
            rows=p.evaluate('x=>specialistWindows1c(x)',x);row=next(z for z in rows if z['id']==spec['id'])
            ck(row['claimIds']==[spec['own'],cid] and row['rankEffect']=='none' and row['progress']=='unknown' and set(row['sourceUrls'])=={claims[spec['own']]['source']['url'],claims[cid]['source']['url']},spec['id']+' '+foe+' source and scope')
            ck(not p.evaluate('x=>specialistWindows1c({...x,enemyNames:[]}).length||specialistWindows1c({...x,allyNames:x.enemyNames}).length',x),spec['id']+' absent or contradictory enemy abstains')
    fixture=json.loads((root/'qa/decision_quality_holdout.json').read_text())
    rank="""x=>{const other=opp(x.side),picks={};for(const [r,n] of Object.entries(x.a))picks[x.side+(+r+1)]={n,r:+r};for(const [r,n] of Object.entries(x.e))picks[other+(+r+1)]={n,r:+r};S=validateState({...cp(DEFAULT),mode:'quick',side:x.side,role:x.r,depth:0,weight:x.weight,picks,pool:{},bans:[],onlyPool:false,plans:{}});reindex();const rows=draftCandidates106(S.picks,x.side+(x.r+1)),selected=rows.find(z=>z.n===x.subject);if(!selected)throw Error('illegal fixture');return {scores:rows.map(z=>[z.n,z.rawScore,z.groups,z.parts]),html:pickExplanation106(selected)};}"""
    for case in fixture['cases']:
        if case['id'] not in ('H02','H04','H05'):continue
        for side in ('B','R'):
            for weight in (0,30):
                for mode in ('control','test'):
                    ctx=case[mode];data={'side':side,'weight':weight,'r':case['role'],'a':ctx['allies'],'e':ctx['enemies'],'subject':case['subject']}
                    before,after=[page.evaluate(rank,data) for page in (a,p)]
                    ck(before['scores']==after['scores'],case['id']+' '+side+' '+mode+' score parity')
                    if mode=='test':ck('data-specialist-candidate1c' in after['html'],case['id']+' '+side+' contextual trade-off before pick')
    for side in ('B','R'):
        other='R' if side=='B' else 'B'
        state={'mode':'quick','side':side,'role':3,'depth':0,'picks':{side+'4':{'n':"Kog'Maw",'r':3},other+'1':{'n':'Ornn','r':0},other+'2':{'n':'Rammus','r':1}}}
        result=p.evaluate("""x=>{S=validateState({...cp(DEFAULT),...x});reindex();const d=stratDecision108();return {rows:specialistWindows1c(d.c),brief:stratBrief()}}""",state)
        ck({z['id'] for z in result['rows']}=={'1c-context-specialist-frontline','1c-context-specialist-retaliation'},side+' positive and negative conditions coexist')
        ck(all(x['text'] in result['brief'] and all(u in result['brief'] for u in x['sourceUrls']) for x in result['rows']),side+' export all conditions')
        for tab in ('draft','build','play'):
            p.evaluate("t=>{S.tab=t;render()}",tab);el=p.locator('[data-context-windows1c]')
            ck(el.count()==1 and all(x['text'] in el.text_content() for x in result['rows']),side+' '+tab+' both trade-offs retained')
    # Current legal selected examples: independent real contexts, not synthetic combat outcomes.
    fixtures=[('Master Yi',1,{0:'Nasus',1:'Rammus'},{'1c-context-specialist-yi-wither','1c-context-specialist-yi-hit-cycle'}),('Renekton',0,{0:'Sett'},{'1c-context-specialist-renekton-shield'}),('Graves',1,{0:'Fiora'},{'1c-context-specialist-graves-armor'}),('Varus',3,{0:'Jax'},{'1c-context-specialist-varus-cycle'}),('Xayah',3,{0:'Camille'},{'1c-context-specialist-xayah-dive'}),('Thresh',4,{0:'Poppy'},{'1c-context-specialist-thresh-lantern'}),('Vayne',3,{1:'Nocturne'},{'1c-context-specialist-vayne-wall'})]
    for side in ('B','R'):
        other='R' if side=='B' else 'B'
        for n,r,enemies,expected in fixtures:
            picks={side+str(r+1):{'n':n,'r':r}}
            picks.update({other+str(i+1):{'n':x,'r':i} for i,x in enemies.items()})
            state={'mode':'quick','side':side,'role':r,'depth':0,'picks':picks}
            result=p.evaluate("""x=>{S=validateState({...cp(DEFAULT),...x});reindex();if(JSON.stringify(S.picks)!==JSON.stringify(x.picks))throw Error('fixture not retained');const d=stratDecision108();return {rows:specialistWindows1c(d.c),brief:stratBrief()}}""",state)
            ck({z['id'] for z in result['rows']}==expected,side+' '+n+' exact specialist scope')
            ck(all(z['text'] in result['brief'] and all(u in result['brief'] for u in z['sourceUrls']) for z in result['rows']),side+' '+n+' briefing all trade-offs')
            for tab in ('draft','build','play'):
                p.evaluate("t=>{S.tab=t;render()}",tab);el=p.locator('[data-context-windows1c]')
                ck(el.count()==1 and all(z['text'] in el.text_content() for z in result['rows']),side+' '+n+' '+tab+' all scoped trade-offs')
    # DI pilot: observe actual existing prematch outputs, not an invented
    # target-selection baseline. Ability readiness is not supplied by draft.
    di_rows=[]
    for side in ('B','R'):
        other='R' if side=='B' else 'B'
        for name,role in [('Jax',0),('Rammus',1),('Nasus',0),('Malphite',0),(None,None)]:
            picks={side+'2':{'n':'Master Yi','r':1}}
            if name is not None:
                picks[other+str(role+1)]={'n':name,'r':role}
            state={'mode':'quick','side':side,'role':1,'depth':0,'picks':picks}
            row=p.evaluate("""x=>{S=validateState({...cp(DEFAULT),...x});reindex();
                if(JSON.stringify(S.picks)!==JSON.stringify(x.picks))throw Error('fixture not retained');
                const d=stratDecision108(), foes=d.c.enemyNames||d.c.e;
                return {enemies:foes.filter(Boolean),specialist:specialistWindows1c(d.c),
                    threats:d.q.threats,mission:d.q.mission,fight:d.q.late,
                    legacy:foes.filter(Boolean).flatMap(n=>interaction(n,d.c.n)),
                    counters:foes.filter(Boolean).map(n=>[n,counter(n,d.c.n)]),
                    brief:stratBrief()};}""",state)
            ck(row['enemies']==([name] if name else []),'DI actual enemy scope '+side+' '+str(name))
            for z in row['specialist']:
                ck(z['rankEffect']=='none' and z['progress']=='unknown' and z['text'] in row['brief'],
                   'DI existing uncertainty and brief '+side+' '+str(name))
            if name in ('Jax','Rammus'):
                ck(any(z['id']=='1c-context-specialist-yi-hit-cycle' for z in row['specialist']),
                   'DI existing hit-cycle disclosure '+side+' '+name)
            if name=='Nasus':
                ck(any(z['id']=='1c-context-specialist-yi-wither' for z in row['specialist']),
                   'DI existing wither uncertainty '+side)
            if name is None:
                ck(not row['specialist'] and not row['threats'],'DI unknown enemy abstention '+side)
            di_rows.append({'side':side,'enemy':name,**{k:v for k,v in row.items() if k!='brief'}})
    print("DI_YI_STRATEGY " + json.dumps({'rows':di_rows,'scope':'actual prematch output; no live readiness or target-selection policy'},ensure_ascii=False,sort_keys=True))
    from qa_di_pilot import run as run_di_pilot
    di_pilot=run_di_pilot(p)
    ck(di_pilot['matchedCases']==46 and di_pilot['draftContexts']==8,'DI four-pilot conditional shadow')
    print("DI_SHADOW " + json.dumps(di_pilot,ensure_ascii=False,sort_keys=True))
    from qa_di_pilot import run_prematch
    prematch_review=run_prematch(p)
    ck(prematch_review['observations']==120,'DI prematch-only review policy')
    print("DI_PREMATCH " + json.dumps({k:v for k,v in prematch_review.items() if k!='rows'},sort_keys=True))
    from qa_di_preview import run as run_di_preview
    di_preview=run_di_preview(browser,new,Path('qa/completion'))
    ck(di_preview['cases']==60 and di_preview['rankParity'],'DI separate offline preview')
    print("DI_PREVIEW " + json.dumps(di_preview,ensure_ascii=False,sort_keys=True))
    ck(not errors and not requests,'offline no page errors')
    browser.close()
report={'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'checks':len(checks),'newScopedClaims':len(newclaims),'batchFClaims':39,'batchGClaims':len(newclaims)-65,'remainingNoBaselineOrReview':new_missing,'specialistTemplates':len(post['contextRules']['specialists']),'scope':'Scoped source review and qualitative decision support; no numeric calibration or live combat certification.','pageErrors':errors,'httpRequests':requests,'prematchReview':prematch_review}
Path('/tmp/depth-specialist.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(report,ensure_ascii=False))
