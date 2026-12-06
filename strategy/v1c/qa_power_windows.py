"""Power progression pre-game contract: independent named expectations, no measured strength."""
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
    def rows(n,e=None,allies=None):return p.evaluate('x=>INTELLIGENCE1C.powerWindows(x.n,x.a,x.e)',{'n':n,'e':e or [],'a':allies or []})
    cases=[('Kayle','power_level','Divine Ascent',0),('Nasus','power_damage_stack','Siphoning Strike',0),('Veigar','power_ap_stack','Phenomenal Evil Power',2),('Kayn','power_form','The Darkin Scythe',1),('Renekton','power_resource','Reign of Anger',0),("Kai'Sa",'power_evolution','Living Weapon',3),('Kindred','power_mark','Mark of the Kindred',1)]
    for n,relation,token,r in cases:
        for side,z in [('own',rows(n)),('enemy',rows('Garen',[n])),('ally',rows('Garen',[],[n]))]:
            ck(len(z)==1 and z[0]['relation']==relation and z[0]['side']==side,n+' '+side+' scope')
            z=z[0];ck(z['names']==[n] and bool(z['check']) and z['progress']=='unknown',n+' '+side+' unknown progress')
            ck(z['rankEffect']=='none' and z['inputLevel']=='E3' and z['evidenceLevel']=='E2' and z['claimId'].endswith('-power') and z['sourceUrl'].startswith('https://'),n+' '+side+' provenance')
        ck(token in rows(n)[0]['text'],n+' named own action')
    ck(all(str(x) in rows('Kayle')[0]['text'] for x in (5,9,13)),'Kayle actual milestones')
    ck('50 Nộ' in rows('Renekton')[0]['text'],'Renekton current resource')
    ck('không ép gank' in rows('Kayn')[0]['text'],'Kayn unsafe gank exception')
    ck('Shadow Assassin' in rows('Kayn')[0]['text'] and 'Rhaast' in rows('Kayn')[0]['text'],'both Kayn forms')
    ck('không coi trang bị đề xuất là đã mua' in rows("Kai'Sa")[0]['text'],'planned item is not purchased')
    ck('không ép invade' in rows('Kindred')[0]['text'],'Kindred invade conditional')
    ck('3 dấu' in rows('Kindred')[0]['text'],'Kindred actual milestone')
    ck('5 stack' not in rows('Veigar')[0]['text'] and '7 stack' not in rows('Veigar')[0]['text'],'conflicting stack count omitted')
    ck(not rows('Master Yi',['Unknown','Garen','Master Yi']),'unreviewed power abstains')
    ck(not rows('Unknown',['Kayn']),'unknown player abstains')
    ck(len(rows('Garen',['Kayn','Kayn']))==1,'dedupe')
    ck(len(rows('Kayle',['Kayn','Renekton','Nasus'],['Kindred','Veigar']))==4,'own two enemies one ally bounded')
    ck(rows('Garen',['Kayn','Renekton','Nasus'])==rows('Garen',['Nasus','Renekton','Kayn']),'deterministic ordering')
    ck(p.evaluate("INTELLIGENCE1C.survivalWindows('Garen',[],['Kindred'])[0].relation==='shared_death_zone' && INTELLIGENCE1C.powerWindows('Garen',[],['Kindred'])[0].relation==='power_mark'"),'Kindred two independent ability claims coexist')
    script="""x=>{S=cp(DEFAULT);S.mode='quick';S.depth=0;S.side=x.s;S.role=x.r;S.picks={[x.s+(x.r+1)]:{n:x.n,r:x.r}};if(x.e)S.picks[opp(x.s)+(x.er+1)]={n:x.e,r:x.er};reindex();const d=stratDecision108();return {b:d.b,order:d.order,core:d.q.core,mission:d.q.mission,legacy:d.q.commitRules,power:d.q.powerWindows||[],brief:stratBrief()}}"""
    for side in ('B','R'):
        for n,rel,token,r in cases:
            x={'s':side,'n':n,'r':r,'e':'','er':0}
            pre,post=[page.evaluate(script,x) for page in pages]
            ck(all(pre[k]==post[k] for k in ('b','order','core','mission','legacy')),side+' '+n+' own existing decision parity')
            ck(len(post['power'])==1 and post['power'][0]['side']=='own' and token in post['brief'] and post['power'][0]['sourceUrl'] in post['brief'],side+' '+n+' own no enemy export')
            x={'s':side,'n':'Master Yi','r':1,'e':n,'er':r}
            pre,post=[page.evaluate(script,x) for page in pages]
            ck(all(pre[k]==post[k] for k in ('b','order','core','mission','legacy')),side+' '+n+' enemy existing decision parity')
            ck(len(post['power'])==1 and post['power'][0]['side']=='enemy' and post['power'][0]['sourceUrl'] in post['brief'],side+' '+n+' enemy export')
    for tab in ('build','play'):
        p.evaluate('(t)=>{S.tab=t;render()}',tab)
        ck('Ngưỡng sức mạnh' in p.locator('#app').inner_text() and 'Chưa biết tiến độ thực tế' in p.locator('#app').inner_text(),'actual '+tab+' panel')
    p.evaluate("()=>{S.picks={B1:{n:'Kayle',r:0}};S.side='B';S.role=0;S.tab='build';reindex();render()}")
    ck('Divine Ascent' in p.locator('#app').inner_text(),'own power rendered with no enemies')
    p.locator('.nav[data-value="draft"]').click();p.locator('[data-cp-clear="pick:B1"]').click();ck(p.evaluate('!stratDecision108()'),'delete own clears power')
    script2="""()=>{S=cp(DEFAULT);S.mode='quick';S.side='B';S.role=0;S.depth=0;S.picks={R1:{n:'Renekton',r:0},B2:{n:'Kindred',r:1}};reindex();const rs=draftCandidates106(S.picks,'B1');return {scores:rs.map(x=>[x.n,x.rawScore,x.score,x.parts]),html:pickExplanation106(rs.find(x=>x.n==='Kayle'))}}"""
    pre,post=[page.evaluate(script2) for page in pages]
    ck(pre['scores']==post['scores'],'Draft numerical score exact')
    ck(all(x in post['html'] for x in ['Divine Ascent','50 Nộ','Kindred','Nguồn 1']),'Draft own enemy ally power explanation')
    ck(not errors,'no JS errors');ck(not requests,'offline');browser.close()
print(json.dumps({'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'baselineSha256':hashlib.sha256(old.read_bytes()).hexdigest(),'checks':len(checks),'passed':checks,'pageErrors':errors,'httpRequests':requests},ensure_ascii=False,indent=2))
