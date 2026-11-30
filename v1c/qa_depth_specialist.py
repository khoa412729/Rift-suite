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
    ck(len(newclaims)==26 and len({(x['champion'],x['field']) for x in newclaims})==26,'26 new unique scoped fields')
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
    ck(old_missing==749 and new_missing==723,'26 actual gaps addressed, not field-wide verified')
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
    ck(not errors and not requests,'offline no page errors')
    browser.close()
report={'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'checks':len(checks),'newScopedClaims':len(newclaims),'remainingNoBaselineOrReview':new_missing,'specialistTemplates':len(post['contextRules']['specialists']),'scope':'Scoped source review and qualitative decision support; no numeric calibration or live combat certification.','pageErrors':errors,'httpRequests':requests}
Path('/tmp/depth-specialist.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(report,ensure_ascii=False))
