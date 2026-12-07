"""Named role-allocation holdouts; software decision controls, not empirical efficacy."""
from pathlib import Path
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
        p.set_content(f.read_text().replace('<head>','<head>'+shim,1));pages.append(p)
    pre,p=pages
    script="""x=>{S=validateState({...cp(DEFAULT),...x});reindex();const d=stratDecision108(),q=d.q;return {b:d.b,order:d.order,bans:banDetails106(),threats:q.threats,engage:q.engage,engageType:q.engageType,carry:q.carry,side:q.sideCarry,peel:q.peel,notes:q.assignmentNotes||[],synthesis:q.synthesis,macro:q.macroBranches,brief:stratBrief(),style:q.style,win:q.win}}"""
    def fixture(s,allies,plans=None):
        other='R' if s=='B' else 'B'
        enemies=[('Darius',0),('Vi',1),('Lux',2),('Ashe',3),('Soraka',4)]
        return {'mode':'draft','side':s,'slot':2,'role':1,'depth':0,'buildMode':'base','plans':plans or {},'picks':{side+str(i+1):{'n':n,'r':r} for side,t in [(s,allies),(other,enemies)] for i,(n,r) in enumerate(t)}}
    def run(x,label):
        a,b=[page.evaluate(script,x) for page in pages]
        ck(all(a[k]==b[k] for k in ('b','order','bans','threats','engage','engageType')),label+' build/ban/threat/engage parity')
        ck(not b['side'] or b['side'] not in (b['engage'],b['peel'],b['carry']),label+' no simultaneous side assignment')
        records.append({'case':label,'before':{k:a[k] for k in ('carry','side','peel')},'after':{k:b[k] for k in ('carry','side','peel')},'notes':b['notes']})
        return b
    for s in ('B','R'):
        for yr,vr in [(-1,-1),(0,3),(3,0)]:
            x=fixture(s,[('Yasuo',yr),('Lee Sin',1),('Ahri',2),('Vayne',vr),('Lulu',4)])
            d=run(x,s+' Yasuo/Vayne '+str(yr))
            if yr==-1:
                ck(d['carry']=='Vayne' and d['side'] is None,s+' flex Yasuo not forced into side')
                ck(any('Yasuo' in n for n in d['notes']),s+' flex disclosure')
                ck(all(n in d['brief'] for n in d['notes']),s+' export disclosure')
                texts=[]
                for tab in ('draft','build','play'):
                    p.evaluate('(t)=>{S.tab=t;render()}',tab)
                    texts.append(p.locator('[data-synthesis1c]').inner_text())
                ck(texts[0]==texts[1]==texts[2] and 'Yasuo' in texts[0],s+' shared three-surface disclosure')
            elif yr==0:ck(d['side']=='Yasuo' and d['carry']=='Vayne',s+' fixed side specialist')
            else:ck(d['carry']=='Yasuo' and d['side'] is None,s+' fixed ADC priority')
        for gr,sr in [(-1,-1),(0,2),(2,0)]:
            x=fixture(s,[('Gragas',gr),('Lee Sin',1),('Swain',sr),('Jinx',3),('Pyke',4)],{'Gragas:0':'ap','Gragas:2':'apburst'})
            d=run(x,s+' Gragas peel '+str(gr))
            ck(d['carry']=='Jinx',s+' known carry retained')
            ck((d['peel']=='Gragas')==(gr==2),s+' peel eligibility requires all projections or fixed eligible role')
            if gr==-1:ck(any('Gragas' in n for n in d['notes']),s+' mixed peel disclosure')
        x=fixture(s,[('Fiora',0),('Lee Sin',1),('Ahri',2),('Jinx',3),('Lulu',4)])
        d=run(x,s+' Fiora fixed')
        ck(d['side']=='Fiora' and d['carry']=='Jinx' and d['peel']=='Lulu',s+' stable complementary assignments')
    # H18 remediation: reserve one of multiple known side-capable damage sources for grouping.
    # Independent named expected outcomes; original 14 cases above remain unmodified.
    for s in ('B','R'):
        other='R' if s=='B' else 'B'
        def partial(allies):
            return {'mode':'quick','side':s,'role':0,'depth':0,'buildMode':'base','picks':{
                **{s+str(r+1):{'n':n,'r':r} for r,n in allies.items()},
                **{other+str(r+1):{'n':n,'r':r} for r,n in {0:'Garen',1:'Vi',2:'Ahri'}.items()}}}
        x=partial({0:'Fiora',1:'Lee Sin',2:'Yasuo'})
        d=run(x,s+' multiple side damage sources')
        ck(d['carry'] in ('Fiora','Yasuo') and d['side'] in ('Fiora','Yasuo') and d['side']!=d['carry'],s+' reserve distinct grouping DPS')
        ck(any('hội quân dự phòng' in n and 'Không mặc định ưu tiên toàn bộ tài nguyên' in n for n in d['notes']),s+' conditional fallback not guaranteed resource allocation')
        ck(all(n in d['brief'] for n in d['notes']),s+' reserve disclosure export')
        texts=[]
        for tab in ('draft','build','play'):
            p.evaluate('(t)=>{S.tab=t;render()}',tab)
            texts.append(p.locator('[data-synthesis1c]').inner_text())
        ck(texts[0]==texts[1]==texts[2] and 'hội quân dự phòng' in texts[0],s+' shared fallback disclosure')
        x=partial({0:'Fiora',1:'Lee Sin'})
        d=run(x,s+' one known side candidate')
        ck(d['carry'] is None and d['side']=='Fiora' and not any('hội quân dự phòng' in n for n in d['notes']),s+' no invented fight carry from one specialist')
        x=partial({0:'Fiora',1:'Lee Sin',2:'Yasuo',3:'Jinx'})
        d=run(x,s+' actual fight carry added')
        ck(d['carry']=='Jinx' and d['side'] in ('Fiora','Yasuo') and not any('hội quân dự phòng' in n for n in d['notes']),s+' real fight carry takes priority')
    ck(not errors,'no JS errors');ck(not requests,'offline');browser.close()
result={'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'cases':len(records),'checks':len(checks),'passed':checks,'records':records,'pageErrors':errors,'httpRequests':requests}
Path('/tmp/team-assignment.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(result,ensure_ascii=False))
