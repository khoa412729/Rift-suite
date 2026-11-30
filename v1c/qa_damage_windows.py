"""Named damage delivery benchmark, source-derived expectations, no empirical outcome claim."""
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
        p.set_content(f.read_text().replace('<head>','<head>'+shim,1));pages.append(p)
    a,p=pages
    def rows(n,e):return p.evaluate('x=>INTELLIGENCE1C.damageWindows(x.n,x.e)',{'n':n,'e':e})
    cases=[('Jax','Master Yi','attack_denial','Wuju Style'),('Shen','Master Yi','attack_denial',"Spirit's Refuge"),('Yasuo','Ashe','projectile_denial','Enchanted Crystal Arrow'),('Yasuo','Lux','beam_exception','Final Spark'),('Jax','Ashe','spell_exception','Enchanted Crystal Arrow'),('Shen','Ashe','spell_exception','Enchanted Crystal Arrow'),('Jax','Lux','spell_exception','Final Spark'),('Shen','Lux','spell_exception','Final Spark')]
    for defender,source,relation,token in cases:
        for n,e in ((defender,source),(source,defender)):
            z=rows(n,[e]);ck(len(z)==1 and z[0]['relation']==relation,n+' vs '+e+' mechanism')
            z=z[0];ck(token in z['text'] and z['names']==[e],n+' vs '+e+' named advice')
            ck(z['rankEffect']=='none' and z['inputLevel']=='E3' and z['evidenceLevel']=='E2' and len(set(z['claimIds']))==2 and len(set(z['sourceUrls']))==2,n+' vs '+e+' dual provenance')
    ck('Không suy ra Alpha Strike chắc chắn xuyên E' in rows('Master Yi',['Jax'])[0]['text'],'Alpha Strike untested exception')
    ck('không bảo đảm đòn đánh trúng' in rows('Jax',['Master Yi'])[0]['text'],'true damage not attack guarantee')
    ck('không áp dụng cho toàn bộ' in rows('Lux',['Yasuo'])[0]['text'],'Lux ultimate only')
    ck('không mặc định miễn kỹ năng' in rows('Shen',['Master Yi'])[0]['text'],'zone not all spell immunity')
    ck(not rows('Yasuo',['Master Yi','Unknown','Yasuo']),'no projectile claim from melee auto')
    ck(not rows('Jax',['Teemo','Garen','Unknown']),'no invented reviewed ability')
    ck(not rows('Master Yi',['Ashe','Lux']),'no defender no pair')
    ck(not rows('Master Yi',[]),'unknown draft abstains')
    ck(len(rows('Master Yi',['Jax','Jax']))==1,'no duplicate')
    multi=rows('Master Yi',['Jax','Shen']);ck(len(multi)==2 and all(x['relation']=='attack_denial' for x in multi),'two attack denial threats')
    ck(multi==rows('Master Yi',['Shen','Jax']),'deterministic ordering')
    z=rows('Yasuo',['Ashe','Lux']);ck([x['relation'] for x in z]==['beam_exception','projectile_denial'],'exception not lost under multiple threats')
    ck(not p.evaluate("INTELLIGENCE1C.accessWindows('Poppy',['Lux','Jax']).length"),'delivery claims do not leak into access family')
    script="""x=>{S=cp(DEFAULT);S.mode='quick';S.depth=0;S.side=x.s;S.role=x.r;S.picks={[x.s+(x.r+1)]:{n:x.n,r:x.r},[opp(x.s)+(x.er+1)]:{n:x.e,r:x.er}};reindex();const d=stratDecision108();return {b:d.b,order:d.order,core:d.q.core,mission:d.q.mission,windows:d.q.commitRules.filter(x=>x.family==='delivery'),legacy:d.q.commitRules.filter(x=>x.family!=='delivery'),brief:stratBrief(),build:own115(d).build}}"""
    for side in ('B','R'):
        for n,e,r,er,token in [('Master Yi','Jax',1,0,'Counter Strike'),('Shen','Master Yi',0,1,'Wuju Style'),('Yasuo','Ashe',2,3,'Enchanted Crystal Arrow'),('Lux','Yasuo',2,2,'Final Spark')]:
            x={'s':side,'n':n,'e':e,'r':r,'er':er}
            pre,post=[page.evaluate(script,x) for page in pages]
            ck(all(pre[k]==post[k] for k in ('b','order','core','mission','legacy')),side+' '+n+' build and old advice preserved')
            ck(len(post['windows'])==1 and token in post['brief'] and 'không tự đổi core' in post['build'],side+' '+n+' shared advice')
            ck(all(url in post['brief'] for url in post['windows'][0]['sourceUrls']),side+' '+n+' dual source export')
    for tab in ('build','play'):
        p.evaluate('(t)=>{S.tab=t;render()}',tab);ck('Final Spark' in p.locator('#app').inner_text(),'actual '+tab+' damage advice')
    # Actual draft candidates; compare entire score parts, not just top rank.
    script2="""()=>{S=cp(DEFAULT);S.mode='quick';S.side='B';S.role=1;S.depth=0;S.picks={R1:{n:'Jax',r:0},R5:{n:'Shen',r:4}};reindex();const rows=draftCandidates106(S.picks,'B2');return {scores:rows.map(x=>[x.n,x.rawScore,x.score,x.parts]),html:pickExplanation106(rows.find(x=>x.n==='Master Yi'))}}"""
    pre,post=[page.evaluate(script2) for page in pages]
    ck(pre['scores']==post['scores'],'Draft exact scoring')
    ck('Counter Strike' in post['html'] and "Spirit&#39;s Refuge" in post['html'].replace("Spirit's Refuge","Spirit&#39;s Refuge") and 'Nguồn 2' in post['html'],'Draft both threats and sources')
    # Real picker sequence across both sides; new source panel allowed, no stale tactical advice.
    for side in ('B','R'):
        p.evaluate("""s=>{S=cp(DEFAULT);S.mode='quick';S.depth=0;S.side=s;S.role=1;guided109=false;pending82=null;reindex();update()}""",side)
        p.locator('[data-guide109]').click();p.locator('.cp8-input').fill('Master Yi');p.locator('[data-cp-value="Master Yi"]').click()
        ck(p.evaluate('guided109&&pickerActive8?.key==="pick:"+S.side+"1"'),side+' guided sequence still works')
        p.locator('[data-cp-close]').click();ck(p.evaluate('!guided109&&!pickerActive8'),side+' guided cancel')
        p.locator('[data-cp-open="pick:'+('R' if side=='B' else 'B')+'1"]').click();p.locator('.cp8-input').fill('Jax');p.locator('[data-cp-value="Jax"]').click()
        ck(p.evaluate("stratDecision108().q.commitRules.some(x=>x.family==='delivery')"),side+' actual pick activates')
        p.locator('.nav[data-value="build"]').click();ck('Counter Strike' in p.locator('#app').inner_text(),side+' build UI')
        p.locator('.nav[data-value="play"]').click();ck('Counter Strike' in p.locator('#app').inner_text(),side+' game plan UI')
        p.locator('.nav[data-value="draft"]').click();p.locator('[data-cp-clear="pick:'+('R' if side=='B' else 'B')+'1"]').click()
        ck(p.evaluate("!stratDecision108().q.commitRules.some(x=>x.family==='delivery')&&!active108&&frame108===null"),side+' deletion clears reviewed advice and cache')
    ck(not errors,'no JS errors');ck(not requests,'offline');browser.close()
print(json.dumps({'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'baselineSha256':hashlib.sha256(old.read_bytes()).hexdigest(),'checks':len(checks),'passed':checks,'pageErrors':errors,'httpRequests':requests},ensure_ascii=False,indent=2))
