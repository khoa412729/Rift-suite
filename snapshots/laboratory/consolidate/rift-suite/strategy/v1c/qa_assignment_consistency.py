"""Role-dependent engage eligibility, actual selected archetype, and unchanged rank/build.
Independent named expectations: no simulated match, no measured outcomes.
"""
from pathlib import Path
from itertools import permutations
import hashlib,json,sys
from playwright.sync_api import sync_playwright
old,new=map(Path,sys.argv[1:3]);checks=[];records=[];errors=[];requests=[]
def ck(v,label):
    assert v,label
    checks.append(label)
shim='<script>Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});</script>'
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);pages=[]
    for f in (old,new):
        p=browser.new_page(viewport={'width':390,'height':844})
        p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
        p.set_default_timeout(8000);p.set_content(f.read_text().replace('<head>','<head>'+shim,1));pages.append(p)
    a,p=pages
    rolemap=a.evaluate('()=>Object.fromEntries(NAMES.map(n=>[n,roles(n)]))')
    ck(0 in rolemap['Gragas'] and 2 in rolemap['Gragas'] and 0 in rolemap['Swain'] and 2 in rolemap['Swain'],'named flex fixture supported')
    def feasible(picks,side):
        rows=[(k,v) for k,v in picks.items() if k[0]==side]
        paths=[rs for rs in permutations(range(5),len(rows)) if all(r in ([v['r']] if v['r']>=0 else rolemap[v['n']]) for (_,v),r in zip(rows,rs))]
        assert paths
        return {v['n']:sorted({rs[i] for rs in paths}) for i,(_,v) in enumerate(rows)}
    def fixture(side,n='Master Yi',flex=True,gragas_role=0,extra_opener=False,plans=None):
        other='R' if side=='B' else 'B'
        allies=[('Gragas',-1 if flex else gragas_role),(n,1),('Swain',-1 if flex else 2 if gragas_role==0 else 0),('Jinx',3),('Nautilus' if extra_opener else 'Lulu',4)]
        enemies=[('Darius',0),('Lee Sin',1),('Ahri',2),('Ashe',3),('Soraka',4)]
        return {'mode':'draft','slot':2,'side':side,'role':1,'depth':0,'buildMode':'base','plans':plans or {'Gragas:0':'tank','Gragas:2':'apburst'},'picks':{s+str(i+1):{'n':nn,'r':rr} for s,t in ((side,allies),(other,enemies)) for i,(nn,rr) in enumerate(t)}}
    script="""x=>{S=validateState({...cp(DEFAULT),...x});reindex();const d=stratDecision108(),q=d.q;return {c:d.c,b:d.b,order:d.order,engage:q.engage,type:q.engageType,uncertain:!!q.engageUncertain,personal:q.personal,kind:q.kind,mission:q.mission,late:q.late,synthesis:q.synthesis,macro:q.macroBranches,threats:q.threats,phase:q.phase,brief:stratBrief(),bans:banDetails106()}}"""
    def read(x,label):
        pre,post=[page.evaluate(script,x) for page in pages]
        ck(pre['b']==post['b'] and pre['order']==post['order'] and pre['bans']==post['bans'],label+' build/order/ban exact')
        ck(pre['threats']==post['threats'],label+' existing threat rules preserved')
        if not post['c']['complete']:ck(post['phase'] is None,label+' no inferred phase')
        records.append({'label':label,'before':{k:pre[k] for k in ('engage','type','uncertain','personal')},'after':{k:post[k] for k in ('engage','type','uncertain','personal')}})
        return post
    for side in ('B','R'):
        x=fixture(side);ck(feasible(x['picks'],side)['Gragas']==[0,2],side+' independent Gragas roles')
        d=read(x,side+' mixed Gragas')
        ck(d['engage']=='Gragas' and d['type']=='conditional' and d['uncertain'],side+' mixed flex is not primary')
        ck(d['kind']=='reset' and d['personal']=='follow',side+' Yi stays cleanup')
        ck('xác nhận role và build thực tế' in d['synthesis']['setup'] and 'xác nhận role và build thực tế' in d['brief'],side+' explicit condition in shared advice')
        ck(not any('Để Gragas mở' in z['action'] for z in d['macro']),side+' macro does not rely on mixed opener')
        texts=[]
        for tab in ('draft','build','play'):
            p.evaluate('(t)=>{S.tab=t;render()}',tab);el=p.locator('[data-synthesis1c]')
            ck(el.count()==1,side+' selected '+tab+' summary')
            texts.append(el.inner_text())
        ck(texts[0]==texts[1]==texts[2],side+' identical synthesis across surfaces')
        d=read(fixture(side,extra_opener=True),side+' reliable alternative')
        ck(d['engage']=='Nautilus' and d['type']=='primary' and not d['uncertain'],side+' known primary beats mixed candidate')
        d=read(fixture(side,flex=False,gragas_role=0),side+' tank Gragas confirmed')
        ck(d['engage']=='Gragas' and d['type']=='primary' and not d['uncertain'],side+' tank plan is primary')
        d=read(fixture(side,flex=False,gragas_role=2),side+' AP Gragas confirmed')
        ck(d['engage']!='Gragas' or d['type']!='primary',side+' AP burst not tank opener')
        # Actual selected player's planned archetype controls personal role.
        for plan,kind,category in [('tank','front','primary'),('bruiser','follow','conditional')]:
            x=fixture(side,n='Jarvan IV',flex=False,gragas_role=2,plans={'Gragas:2':'apburst','Jarvan IV:1':plan})
            d=read(x,side+' own Jarvan '+plan)
            ck(d['b']['plan']==plan and d['b']['decision']['manual'] and d['kind']==kind,side+' actual locked '+plan)
            ck(d['engage']=='Jarvan IV' and d['type']==category and d['personal']==category,side+' own mission matches '+plan)
    # Fixed and empty state, including role-local uncertainty guard.
    for side in ('B','R'):
        other='R' if side=='B' else 'B'
        x={'mode':'quick','side':side,'role':1,'picks':{side+'2':{'n':'Master Yi','r':1},other+'2':{'n':'Lee Sin','r':1}}}
        d=read(x,side+' partial own Yi')
        ck(d['engage'] is None and d['kind']=='reset' and 'không tự mở' in d['synthesis']['setup'],side+' no invented opener')
        p.evaluate("()=>{S.tab='draft';render()}");p.locator('[data-cp-clear="pick:'+other+'2"]').click()
        ck(p.evaluate("stratDecision108().q.threats.length===0"),side+' actual opponent removal')
    ck(not errors,'no JS errors');ck(not requests,'offline');browser.close()
report={'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'baselineSha256':hashlib.sha256(old.read_bytes()).hexdigest(),'cases':len(records),'checks':len(checks),'passed':checks,'records':records,'pageErrors':errors,'httpRequests':requests}
Path('/tmp/assignment-consistency.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='passed'},ensure_ascii=False))
