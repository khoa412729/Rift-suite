"""Conditional synthesis benchmark; fixed human-readable expectations, no empirical match outcomes."""
from pathlib import Path
import hashlib,json,sys
from playwright.sync_api import sync_playwright
old,new=map(Path,sys.argv[1:3]);checks=[];errors=[];requests=[]
def ck(v,label):
    assert v,label
    checks.append(label)
shim='<script>Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});</script>'
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);pages=[]
    for f in (old,new):
        p=browser.new_page(viewport={'width':390,'height':844})
        p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
        p.set_default_timeout(5000);p.set_content(f.read_text().replace('<head>','<head>'+shim,1));pages.append(p)
    a,p=pages
    def state(n,r,allies,enemies,side='B',plan=None):
        opp='R' if side=='B' else 'B'
        picks={side+str(r+1):{'n':n,'r':r}}
        for role,name in allies:picks[side+str(role+1)]={'n':name,'r':role}
        for role,name in enemies:picks[opp+str(role+1)]={'n':name,'r':role}
        return {'mode':'quick','depth':0,'role':r,'side':side,'picks':picks,**({'plans':{n+':'+str(r):plan}} if plan else {})}
    script="""x=>{S=validateState({...cp(DEFAULT),...x});reindex();const d=stratDecision108();const q={...d.q};delete q.synthesis;return {b:d.b,order:d.order,q,alerts:d.alerts,scope:d.scope,s:d.q.synthesis||null,brief:stratBrief()}}"""
    def decision(x):
        pre,post=[page.evaluate(script,x) for page in pages]
        ck(all(pre[k]==post[k] for k in ('b','order','q','alerts','scope')),'prior decisions preserved '+str(x['side'])+' '+str(x['role'])+' '+str(len(x['picks'])))
        s=post['s'];ck(s['readiness']=='unknown' and s['rankEffect']=='none','no live readiness or weights')
        ck(len(s['primary'])<=2 and bool(s['fallback']),'bounded primary and fallback')
        ids=[z['id'] for g in s['primary']+s['additional'] for z in g['checks']]
        expected=[z['id'] for z in post['q']['commitRules']+post['q']['powerWindows']]
        ck(len(ids)==len(set(ids)) and set(ids)==set(expected),'all original conditions retained exactly once')
        ck('ƯU TIÊN TRƯỚC GIAO TRANH' in post['brief'] and s['setup'] in post['brief'] and s['fallback'] in post['brief'],'same summary in export')
        return post
    for side in ('B','R'):
        x=state('Master Yi',1,[(0,'Garen'),(2,'Ahri'),(3,'Ashe'),(4,'Nautilus')],[(0,'Jax'),(1,'Kindred'),(2,'Kayle'),(3,'Ezreal'),(4,'Lulu')],side)
        d=decision(x);s=d['s'];ck([g['id'] for g in s['primary']]==['delivery','finish'],side+' Yi attack denial and death prevention before scaling')
        ck('Nautilus' in s['setup'] and 'không mở trước' in s['setup'],side+' reset follows actual allied opener')
        ck(any(g['id']=='progression' and 'Kayle' in g['names'] for g in s['additional']),side+' scaling preserved but not combat permission')
        ck('Jax' in s['primary'][0]['names'] and 'Kindred' in s['primary'][1]['names'],side+' named blocking conditions')
        texts=[]
        for tab in ('draft','build','play'):
            p.evaluate('(t)=>{S.tab=t;render()}',tab)
            el=p.locator('[data-synthesis1c]');ck(el.count()==1,side+' '+tab+' single synthesis')
            texts.append(el.inner_text())
        ck(texts[0]==texts[1]==texts[2],side+' same selected decision across views')
        d=decision(state('Master Yi',1,[(0,'Shen'),(2,'Veigar'),(3,'Jinx'),(4,'Lulu')],[(0,'Garen'),(1,'Vi'),(2,'Ahri'),(3,'Ashe'),(4,'Nautilus')],side))
        ck('không tự mở' in d['s']['setup'] or 'không mở trước' in d['s']['setup'],side+' no primary Yi even when lacking engage')
        d=decision(state('Lux',2,[(1,'Kindred')],[(2,'Yasuo'),(0,'Tryndamere')],side));s=d['s'];g=next(g for g in s['primary']+s['additional'] if g['id']=='finish')
        ck({'Kindred','Tryndamere'}<=set(g['names']),side+' shared lethal conditions grouped')
        ck(any('Final Spark' in z['label'] for g in s['primary']+s['additional'] if g['id']=='response' for z in g['checks']),side+' beam exception not a delivery blocker')
        ck(not any(g['id']=='delivery' for g in s['primary']+s['additional']),side+' no false projectile denial')
        d=decision(state('Kayle',0,[],[],side));ck(d['q']['style'] is None and not d['q']['phase'] and d['s']['primary'][0]['id']=='progression',side+' blind own progress not full team plan')
        d=decision(state('Master Yi',1,[],[],side,'bruiser'));ck(not d['s']['primary'] and 'không tự mở' in d['s']['setup'] and d['b']['decision']['manual'],side+' manual build and blind abstention')
    # Regression for M07, predeclared in decision_quality_cases.json before the first audit.
    for side in ('B','R'):
        d=decision(state('Master Yi',1,[(0,'Garen'),(2,'Ahri'),(3,'Ashe'),(4,'Nautilus')],[(0,'Jax'),(1,'Kindred'),(2,'Veigar'),(3,'Ezreal'),(4,'Lulu')],side))
        s=d['s']
        ck([g['id'] for g in s['primary']]==['delivery','finish'],side+' retain reviewed direct blockers')
        g=next(g for g in s['additional'] if g['id']=='control')
        ck({'Veigar','Lulu'}<=set(g['names']),side+' multi-lock explicit group')
        z=next(z for z in g['checks'] if z['id']=='1c-lock-chain')
        ck(not z['claimIds'] and not z['sourceUrls'] and 'tag baseline' in z['text'],side+' inherited lock is not promoted')
        for tab in ('draft','build','play'):
            p.evaluate('(t)=>{S.tab=t;render()}',tab)
            el=p.locator('[data-synthesis1c]')
            ck('Khống chế' in el.text_content() and 'Veigar + Lulu' in el.text_content(),side+' explicit control retained in '+tab)
    # A real reviewed control window and inherited lock row in opposite insertion orders.
    mixed=p.evaluate("""()=>{const rows=INTELLIGENCE1C.controlWindows('Nautilus',['Olaf','Ahri','Vi']);const legacy={id:'1c-lock-chain',names:['Vi','Ahri'],text:'Inherited multi-lock condition',inputLevel:'E1'};const poke={id:'1c-poke-window',names:['Ahri'],text:'Poke condition',inputLevel:'E1'};const run=x=>INTELLIGENCE1C.synthesize('Nautilus',[],['Olaf','Ahri','Vi'],x,[],{kind:'front'});const a=run([legacy,poke,...rows]),b=run([...rows,poke,legacy]);return {a,b,reviewed:rows.length}}""")
    ck(mixed['reviewed']>0,'actual reviewed control fixture active')
    ck(mixed['a']==mixed['b'],'mixed control priority independent of order')
    groups={g['id']:g for g in mixed['a']['primary']+mixed['a']['additional']}
    ck(groups['control']['priority']>groups['pressure']['priority'],'reviewed control priority retained')
    ck(len(groups['control']['checks'])==2 and len(groups['pressure']['checks'])==1,'multi-lock grouped; poke stays pressure')
    ck(any(z['sourceUrls'] for z in groups['control']['checks']) and any(not z['sourceUrls'] for z in groups['control']['checks']),'mixed provenance not merged into false certainty')
    # Candidate uses same classification, without pretending its future build/mission is locked.
    script2="""()=>{S=cp(DEFAULT);S.mode='quick';S.side='B';S.role=1;S.depth=0;S.picks={R1:{n:'Jax',r:0},R2:{n:'Kindred',r:1}};reindex();const rs=draftCandidates106(S.picks,'B2');return {scores:rs.map(x=>[x.n,x.rawScore,x.score,x.parts]),html:pickExplanation106(rs.find(x=>x.n==='Master Yi'))}}"""
    pre,post=[page.evaluate(script2) for page in pages]
    ck(pre['scores']==post['scores'],'Draft scores exact')
    ck(all(x in post['html'] for x in ['Ưu tiên trước giao tranh','Chưa khóa build','Jax','Kindred','Kết liễu','Gây sát thương']),'candidate synthesis is provisional and named')
    # Actual edits clear prior conditions.
    x=state('Master Yi',1,[],[(0,'Jax')]);decision(x)
    p.evaluate("()=>{S.tab='draft';render()}");p.locator('[data-cp-clear="pick:R1"]').click()
    ck(p.evaluate("!stratDecision108().q.synthesis.primary.length"),'enemy removal clears synthesis')
    ck(not errors,'no JS errors');ck(not requests,'offline');browser.close()
print(json.dumps({'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'baselineSha256':hashlib.sha256(old.read_bytes()).hexdigest(),'checks':len(checks),'passed':checks,'pageErrors':errors,'httpRequests':requests},ensure_ascii=False,indent=2))
