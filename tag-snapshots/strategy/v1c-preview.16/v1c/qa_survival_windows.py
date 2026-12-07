"""Fixed survivability mechanism expectations, not a native game or outcome test."""
from pathlib import Path
import hashlib,json,sys
from playwright.sync_api import sync_playwright
old,new=map(Path,sys.argv[1:3]);checks=[];errors=[];requests=[]
def ck(v,label):
    assert v,label
    checks.append(label)
shim='<script>window.testStore={};Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(k){return testStore[k]??null},setItem(k,v){testStore[k]=String(v)},removeItem(k){delete testStore[k]}}});</script>'
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);pages=[]
    for f in (old,new):
        p=browser.new_page(viewport={'width':390,'height':844})
        p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
        p.set_default_timeout(5000);p.set_content(f.read_text().replace('<head>','<head>'+shim,1));pages.append(p)
    a,p=pages
    def rows(n,e,allies=None):return p.evaluate('x=>INTELLIGENCE1C.survivalWindows(x.n,x.a,x.e)',{'n':n,'e':e,'a':allies or []})
    cases=[('Alistar','damage_reduction','Unbreakable Will',4),('Aatrox','healing_amplification','World Ender',0),('Sett','grit_shield','Haymaker',0),('Fizz','untargetable_window','Playful / Trickster',2),('Tryndamere','death_prevention','Undying Rage',0),('Gwen','outside_zone_denial','Hallowed Mist',0),('Kindred','shared_death_zone',"Lamb's Respite",1)]
    for n,relation,token,r in cases:
        for own,enemy,side in (('Master Yi',n,'enemy'),(n,'Master Yi','own')):
            z=rows(own,[enemy]);ck(len(z)==1 and z[0]['relation']==relation and z[0]['side']==side,n+' '+side+' scope')
            z=z[0];ck(token in z['text'] and z['names']==[n],n+' '+side+' named action')
            ck(z['rankEffect']=='none' and z['inputLevel']=='E3' and z['evidenceLevel']=='E2' and len(z['sourceUrls'])==1 and z['claimId'].endswith('-survival'),n+' '+side+' provenance')
        ck(not rows(n,[]),n+' no opponent abstention')
    ck('không phải bất tử' in rows('Master Yi',['Alistar'])[0]['text'],'damage reduction not death prevention')
    ck('không ép mua' in rows('Master Yi',['Aatrox'])[0]['text'],'antiheal conditional')
    ck('Khiên không phải hồi máu' in rows('Master Yi',['Sett'])[0]['text'],'shield not heal')
    ck('không suy ra' in rows('Master Yi',['Fizz'])[0]['text'].lower(),'untargetability not blanket immunity')
    ck('vẫn có thể chịu sát thương và CC' in rows('Master Yi',['Tryndamere'])[0]['text'],'death prevention not CC immunity')
    ck('ở ngoài' in rows('Master Yi',['Gwen'])[0]['text'] and 'nếu an toàn' in rows('Master Yi',['Gwen'])[0]['text'],'Gwen spatial condition')
    ck('cả hai phe' in rows('Master Yi',['Kindred'])[0]['text'],'enemy Kindred protects both teams')
    ally=rows('Master Yi',['Garen'],['Kindred']);ck(len(ally)==1 and ally[0]['side']=='ally' and 'cứu đối thủ' in ally[0]['text'],'ally Kindred protects enemies too')
    ck(not rows('Master Yi',[],['Kindred']),'no enemy no ally advice')
    ck(not rows('Master Yi',['Garen'],['Sett','Alistar','Gwen']),'no unsupported ally protection')
    ck(not rows('Unknown',['Kindred']),'unknown own identity')
    ck(not rows('Master Yi',['Unknown','Master Yi','Garen']),'no invented opponent')
    ck(len(rows('Master Yi',['Kindred','Kindred']))==1,'deduplicate enemy')
    ck(not any(x['side']=='ally' for x in rows('Master Yi',['Kindred'],['Kindred'])),'conflicting identity no duplicate ally')
    z=rows('Master Yi',['Alistar','Sett','Gwen','Tryndamere','Kindred']);ck([x['relation'] for x in z]==['shared_death_zone','death_prevention','outside_zone_denial'],'prioritize lethal and spatial exceptions')
    ck(z==rows('Master Yi',['Kindred','Gwen','Alistar','Tryndamere','Sett']),'stable threat ordering')
    z=rows('Gwen',['Tryndamere','Sett','Fizz'],['Kindred']);ck(len(z)==5 and [x['side'] for x in z][:2]==['own','ally'],'own and ally windows not crowded out')
    ck(not p.evaluate("INTELLIGENCE1C.accessWindows('Poppy',['Gwen']).length||INTELLIGENCE1C.damageWindows('Jax',['Sett']).length"),'no cross-family leakage')
    script="""x=>{S=cp(DEFAULT);S.mode='quick';S.depth=0;S.side=x.s;S.role=x.r;S.picks={[x.s+(x.r+1)]:{n:x.n,r:x.r},[opp(x.s)+(x.er+1)]:{n:x.e,r:x.er}};if(x.ally)S.picks[x.s+'2']={n:'Kindred',r:1};reindex();const d=stratDecision108();return {b:d.b,order:d.order,core:d.q.core,mission:d.q.mission,legacy:d.q.commitRules.filter(x=>x.family!=='survival'),windows:d.q.commitRules.filter(x=>x.family==='survival'),brief:stratBrief(),build:own115(d).build}}"""
    for side in ('B','R'):
        for n,relation,token,r in cases:
            x={'s':side,'n':'Master Yi','e':n,'r':1,'er':r}
            pre,post=[page.evaluate(script,x) for page in pages]
            ck(all(pre[k]==post[k] for k in ('b','order','core','mission','legacy')),side+' '+n+' prior decision preserved')
            ck(len(post['windows'])==1 and token in post['brief'] and 'không tự đổi core' in post['build'],side+' '+n+' shared advice')
            ck(post['windows'][0]['sourceUrl'] in post['brief'],side+' '+n+' source export')
        x={'s':side,'n':'Lux','e':'Garen','r':2,'er':0,'ally':True}
        pre,post=[page.evaluate(script,x) for page in pages]
        ck(all(pre[k]==post[k] for k in ('b','order','core','mission','legacy')),side+' ally Kindred preserves decision')
        ck(len(post['windows'])==1 and post['windows'][0]['side']=='ally' and "Lamb's Respite" in post['brief'],side+' ally Kindred shared advice')
        for tab in ('build','play'):
            p.evaluate('(t)=>{S.tab=t;render()}',tab);ck("Lamb's Respite" in p.locator('#app').inner_text(),side+' actual '+tab+' ally advice')
        p.evaluate("()=>{delete S.picks[S.side+'2'];reindex();render()}")
        ck(not p.evaluate("stratDecision108().q.commitRules.some(x=>x.family==='survival')"),side+' ally deletion clears advice')
    # Two real candidate contexts, compare all scores and independent new content.
    draft="""x=>{S=cp(DEFAULT);S.mode='quick';S.side=x.s;S.role=2;S.depth=0;S.picks={[x.s+'2']:{n:'Kindred',r:1},[opp(x.s)+'1']:{n:'Tryndamere',r:0},[opp(x.s)+'5']:{n:'Alistar',r:4}};reindex();const rs=draftCandidates106(S.picks,x.s+'3');return {scores:rs.map(x=>[x.n,x.rawScore,x.score,x.parts]),html:pickExplanation106(rs.find(x=>x.n==='Lux'))}}"""
    for side in ('B','R'):
        pre,post=[page.evaluate(draft,{'s':side}) for page in pages]
        ck(pre['scores']==post['scores'],side+' actual Draft score parity')
        ck(all(t in post['html'] for t in ['Lamb','Undying Rage','Unbreakable Will','Nguồn 1']),side+' actual Draft multi-threat and ally source')
    # Own mechanism with actual page and enemy edit: no stale defense advice.
    p.evaluate("""()=>{S=cp(DEFAULT);S.mode='quick';S.side='B';S.role=0;S.depth=0;S.picks={B1:{n:'Gwen',r:0},R1:{n:'Sett',r:0}};reindex();update()}""")
    p.locator('.nav[data-value="play"]').click();ck('Hallowed Mist' in p.locator('#app').inner_text() and 'Haymaker' in p.locator('#app').inner_text(),'own and enemy actual game plan')
    p.locator('.nav[data-value="draft"]').click();p.locator('[data-cp-clear="pick:R1"]').click()
    ck(not p.evaluate("stratDecision108().q.commitRules.some(x=>x.family==='survival')"),'enemy deletion clears own conditional advice')
    ck(not errors,'no JS errors');ck(not requests,'offline');browser.close()
print(json.dumps({'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'baselineSha256':hashlib.sha256(old.read_bytes()).hexdigest(),'checks':len(checks),'passed':checks,'pageErrors':errors,'httpRequests':requests},ensure_ascii=False,indent=2))
