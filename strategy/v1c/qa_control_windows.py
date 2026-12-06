"""Named controls from source review; not a claim of empirical efficacy."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,hashlib
f=Path(sys.argv[1]);checks=[];errors=[];requests=[]
def ck(ok,msg):
    assert ok,msg
    checks.append(msg)
with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);p=b.new_page(viewport={'width':390,'height':844})
    p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
    p.set_content(f.read_text().replace('<head>','<head><script>Object.defineProperty(window,"localStorage",{value:{getItem(){return null},setItem(){},removeItem(){}}});</script>',1))
    def rows(n,e):return p.evaluate('x=>INTELLIGENCE1C.controlWindows(x.n,x.e)',{'n':n,'e':e})
    for champion,token in [('Olaf','Ragnarok'),('Sivir','Spell Shield'),('Morgana','Black Shield')]:
        a=rows('Nautilus',[champion]);ck(len(a)==1 and token in a[0]['text'],champion+' opposing window')
        ck(a[0]['inputLevel']=='E3' and a[0]['evidenceLevel']=='E2' and a[0]['rankEffect']=='none' and a[0]['sourceUrl'].startswith('https://'),champion+' source and no weight')
        own=rows(champion,['Nautilus']);ck(len(own)==1 and token in own[0]['text'],champion+' self protection')
        ck(not rows(champion,[]),champion+' no unsupported advice')
    ck(not rows('Master Yi',['Sivir']),'non-locking champion does not get lock-specific advice')
    ck(not rows('Nautilus',['Unknown','Nautilus']),'unknown/self opponents do not activate')
    ck(len(rows('Nautilus',['Olaf','Olaf']))==1,'duplicate identity not duplicated')
    def own(side):
        return p.evaluate("""s=>{S=cp(DEFAULT);S.mode='quick';S.depth=0;S.side=s;S.role=4;S.picks={[s+'5']:{n:'Nautilus',r:4},[opp(s)+'2']:{n:'Olaf',r:1}};reindex();const d=stratDecision108();return {windows:d.q.commitRules.filter(x=>x.claimId&&!x.family),brief:stratBrief(),items:d.b.items,build:own115(d).build}}""",side)
    a=own('B');z=own('R')
    ck(a['windows']==z['windows'] and len(a['windows'])==1,'both sides same control window')
    ck('Ragnarok' in a['brief'] and a['windows'][0]['sourceUrl'] in a['brief'],'export contains reviewed action and source')
    ck('không tự đổi core' in a['build'],'Build explicitly preserves core')
    p.evaluate('()=>{S.tab="build";render()}');ck('Ragnarok' in p.locator('#app').inner_text(),'actual Build UI action')
    p.evaluate('()=>{S.tab="play";render()}');ck('Ragnarok' in p.locator('#app').inner_text(),'actual Game Plan UI action')
    candidate=p.evaluate("""()=>{S=cp(DEFAULT);S.mode='quick';S.depth=0;S.side='B';S.role=4;S.picks={R2:{n:'Olaf',r:1}};reindex();const x=draftCandidates106(S.picks,'B5').find(x=>x.n==='Nautilus');return {window:candidate115(x).controlWindows,html:pickExplanation106(x)}}""")
    ck(len(candidate['window'])==1 and 'Ragnarok' in candidate['html'],'Draft candidate explanation uses same reviewed window')
    ck(not errors,'no JS errors');ck(not requests,'offline');b.close()
print(json.dumps({'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'checks':len(checks),'passed':checks,'pageErrors':errors,'httpRequests':requests},ensure_ascii=False,indent=2))
