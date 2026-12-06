"""Named access benchmark. Fixed expectations derived from reviewed descriptions, not runtime output."""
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
        p.set_content(f.read_text().replace('<head>','<head>'+shim,1));pages.append(p)
    a,p=pages
    def rows(n,e):return p.evaluate('x=>INTELLIGENCE1C.accessWindows(x.n,x.e)',{'n':n,'e':e})
    cases=[('Poppy','Rakan','conditional_dash','Grand Entrance'),('Poppy','Ezreal','blink_exception','Arcane Shift'),('Poppy','Kassadin','blink_exception','Riftwalk'),('Poppy','Nocturne','unstoppable_exception','Paranoia'),('Janna','Rakan','conditional_dash','Monsoon'),('Janna','Nocturne','unstoppable_exception','Paranoia'),('Janna','Ezreal','blink_exception','Arcane Shift'),('Janna','Kassadin','blink_exception','Riftwalk')]
    for defender,mover,relation,token in cases:
        for n,e in ((defender,mover),(mover,defender)):
            result=rows(n,[e]);ck(len(result)==1 and result[0]['relation']==relation,n+' vs '+e+' relation')
            z=result[0];ck(token in z['text'] and z['names']==[e],n+' vs '+e+' named action')
            ck(z['rankEffect']=='none' and z['evidenceLevel']=='E2' and z['inputLevel']=='E3' and len(set(z['claimIds']))==2 and len(set(z['sourceUrls']))==2,n+' vs '+e+' dual provenance/no weights')
    ck(not rows('Poppy',['Master Yi','Garen','Unknown','Poppy']),'unreviewed mobility is not a reviewed dash claim')
    ck(not rows('Ezreal',['Rakan','Kassadin']),'no defender no access inference')
    ck(not rows('Poppy',[]),'unknown draft abstains')
    ck(len(rows('Poppy',['Rakan','Rakan']))==1,'deduplicate enemy')
    many=rows('Poppy',['Rakan','Ezreal','Nocturne']);ck([x['relation'] for x in many]==['unstoppable_exception','blink_exception','conditional_dash'],'exceptions preserved with multiple threats')
    ck(many==rows('Poppy',['Nocturne','Rakan','Ezreal']),'stable ordering')
    # Actual product state, both sides, partial drafts, no changes to score/build/runes.
    script="""x=>{S=cp(DEFAULT);S.mode='quick';S.depth=0;S.side=x.s;S.role=x.r;S.picks={[x.s+(x.r+1)]:{n:x.n,r:x.r},[opp(x.s)+(x.er+1)]:{n:x.e,r:x.er}};reindex();const d=stratDecision108();return {b:d.b,order:d.order,core:d.q.core,mission:d.q.mission,windows:d.q.commitRules.filter(x=>x.family==='access'),brief:stratBrief(),build:own115(d).build}}"""
    for side in ('B','R'):
        for n,e,r,er,token in [('Poppy','Rakan',0,4,'Grand Entrance'),('Rakan','Poppy',4,0,'Steadfast Presence'),('Poppy','Ezreal',0,3,'Arcane Shift'),('Janna','Nocturne',4,1,'Paranoia')]:
            x={'s':side,'n':n,'e':e,'r':r,'er':er}
            pre,post=[page.evaluate(script,x) for page in pages]
            ck(pre['b']==post['b'] and pre['order']==post['order'] and pre['core']==post['core'] and pre['mission']==post['mission'],side+' '+n+' build/mission preserved')
            ck(len(post['windows'])==1 and token in post['brief'] and 'không tự đổi core' in post['build'],side+' '+n+' shared action/export')
            ck(all(url in post['brief'] for url in post['windows'][0]['sourceUrls']),side+' '+n+' export dual source')
    for tab in ('build','play'):
        p.evaluate('(t)=>{S.tab=t;render()}',tab);ck('Paranoia' in p.locator('#app').inner_text(),'actual '+tab+' access advice')
    p.evaluate("()=>{S.picks={B5:{n:'Janna',r:4}};S.side='B';reindex()}")
    ck(p.evaluate("!stratDecision108().q.commitRules.some(x=>x.family==='access')"),'removed enemy clears access advice')
    script2="""()=>{S=cp(DEFAULT);S.mode='quick';S.side='B';S.role=0;S.depth=0;S.picks={R4:{n:'Ezreal',r:3},R5:{n:'Rakan',r:4}};reindex();const rows=draftCandidates106(S.picks,'B1');return {scores:rows.map(x=>[x.n,x.rawScore,x.score,x.parts]),html:pickExplanation106(rows.find(x=>x.n==='Poppy'))}}"""
    pre,post=[page.evaluate(script2) for page in pages]
    ck(pre['scores']==post['scores'],'actual Draft scoring exact equality')
    ck('Arcane Shift' in post['html'] and 'Grand Entrance' in post['html'] and 'Nguồn 2' in post['html'],'actual Draft explanation both windows and sources')
    # H11: four distinct known threats, including two blink exceptions, must not crowd out the dash case.
    for defender in ('Poppy','Janna'):
        e=['Nocturne','Ezreal','Kassadin','Rakan']
        many=rows(defender,e)
        ck([x['relation'] for x in many]==['unstoppable_exception','blink_exception','blink_exception','conditional_dash'],defender+' four reviewed access conditions retained')
        ck(many==rows(defender,list(reversed(e))+['Rakan','Unknown']),defender+' no duplicates and stable ordering')
        ck(all(len(set(x['claimIds']))==2 and x['rankEffect']=='none' for x in many),defender+' provenance retained')
    for side in ('B','R'):
        data=p.evaluate("""s=>{S=cp(DEFAULT);S.mode='quick';S.depth=0;S.side=s;S.role=0;const other=opp(s);S.picks={[s+'1']:{n:'Poppy',r:0},[other+'2']:{n:'Nocturne',r:1},[other+'3']:{n:'Kassadin',r:2},[other+'4']:{n:'Ezreal',r:3},[other+'5']:{n:'Rakan',r:4}};reindex();const q=stratDecision108().q;return {windows:q.commitRules.filter(x=>x.family==='access'),synthesis:q.synthesis,brief:stratBrief()}}""",side)
        ck(len(data['windows'])==4,side+' actual four access rows')
        ids=[z['id'] for g in data['synthesis']['primary']+data['synthesis']['additional'] for z in g['checks']]
        ck(all(ids.count(x['id'])==1 for x in data['windows']),side+' no omitted or duplicate synthesis conditions')
        ck(all(x in data['brief'] for x in ['Grand Entrance','Riftwalk','Arcane Shift','Paranoia']),side+' export all four abilities')
        for tab in ('draft','build','play'):
            p.evaluate('(t)=>{S.tab=t;render()}',tab)
            ck('Grand Entrance' in p.locator('#app').text_content(),side+' '+tab+' retained dash advice')
        p.evaluate("""()=>{S.tab='draft';render()}""")
        p.locator('[data-cp-clear="pick:'+('R' if side=='B' else 'B')+'5"]').click()
        ck(p.evaluate("!stratDecision108().q.commitRules.some(x=>x.family==='access'&&x.relation==='conditional_dash')"),side+' actual deletion clears dash')
    ck(not errors,'no JS errors');ck(not requests,'offline');browser.close()
print(json.dumps({'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'baselineSha256':hashlib.sha256(old.read_bytes()).hexdigest(),'checks':len(checks),'passed':checks,'pageErrors':errors,'httpRequests':requests},ensure_ascii=False,indent=2))
