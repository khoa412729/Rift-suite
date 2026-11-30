"""Current-candidate architecture/semantic audit; scoped exact parity and observed runtime coverage."""
from pathlib import Path
from collections import Counter
from playwright.sync_api import sync_playwright
import hashlib,json,re,sys
root=Path(__file__).resolve().parent.parent
old,new=map(Path,sys.argv[1:3]);checks=[];errors=[];requests=[];observed_actions=set();observed_surfaces=set()
def ck(v,label):
    assert v,label
    checks.append(label)
source={p.name:p.read_text() for p in (root/'v1c/src').glob('*.js')}
app={k:v for k,v in source.items() if not k.startswith('core_')}
alltext='\n'.join(source.values())
# Textual inventory only: indirect references, lexical shadowing and generated callbacks are not statically proven.
defs=[(m.group(1),k) for k,s in app.items() for m in re.finditer(r'^function ([\w$]+)\(',s,re.M)]
inventory=[{'name':n,'module':k,'textReferences':len(re.findall(r'\b'+re.escape(n)+r'\b',alltext))} for n,k in defs]
ck(len({n for n,k in defs})==len(defs),'no duplicate top-level named app declarations')
ck(not re.search(r'\bplanBaseAdjusted1c\b',alltext),'overwritten plan adjustment removed')
ck(not any(re.search(r'(?<![\w$.])'+re.escape(n)+r'\s*=\s*function\b',alltext) for n,k in defs),'no named function overwrite in scanned pattern')
shim='<script>Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});</script>'
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);pages=[]
    for f in (old,new):
        p=browser.new_page(viewport={'width':390,'height':844})
        p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
        p.set_default_timeout(10000)
        if f==new:
            cdp=p.context.new_cdp_session(p);cdp.send('Profiler.enable');cdp.send('Profiler.startPreciseCoverage',{'callCount':True,'detailed':True})
        p.set_content(f.read_text().replace('<head>','<head>'+shim,1));pages.append(p)
    a,p=pages
    cases=[]
    for side in ('B','R'):
        other='R' if side=='B' else 'B'
        for role,n in enumerate(['Kayle','Master Yi','Lux','Varus','Nautilus']):
            for mode in ('base','adaptive'):
                cases.append({'mode':'quick','side':side,'role':role,'depth':0,'buildMode':mode,'picks':{side+str(role+1):{'n':n,'r':role},other+'1':{'n':'Jax','r':0},other+'2':{'n':'Kindred','r':1},other+'3':{'n':'Veigar','r':2}}})
        cases.append({'mode':'quick','side':side,'role':1,'depth':0,'picks':{},'pool':{'Master Yi':3,'Vi':2,'Jarvan IV':1},'onlyPool':True})
        cases.append({'mode':'quick','side':side,'role':1,'depth':0,'picks':{side+'2':{'n':'Master Yi','r':1}},'plans':{'Master Yi:1':'bruiser'}})
        cases.append({'mode':'draft','side':side,'slot':5,'role':1 if side=='B' else 2,'depth':0,'picks':{'B1':{'n':'Shen','r':-1},'R1':{'n':'Malphite','r':-1},'R2':{'n':'Lee Sin','r':1}}})
    fixture=json.loads((root/'qa/v1a_fixture_reference.json').read_text())['fixture']
    cases.extend([fixture,{**fixture,'buildMode':'base'}])
    full={'mode':'draft','side':'B','slot':2,'role':1,'depth':0,'picks':{'B1':{'n':'Garen','r':0},'B2':{'n':'Master Yi','r':1},'B3':{'n':'Ahri','r':2},'B4':{'n':'Ashe','r':3},'B5':{'n':'Nautilus','r':4},'R1':{'n':'Jax','r':0},'R2':{'n':'Kindred','r':1},'R3':{'n':'Veigar','r':2},'R4':{'n':'Ezreal','r':3},'R5':{'n':'Lulu','r':4}}}
    cases.append(full)
    cases.append({**full,'picks':{k:{**v,'r':-1} if k in ('B1','B5','R1','R5') else v for k,v in full['picks'].items()}})
    snapshot="""x=>{S=validateState({...cp(DEFAULT),...x});reindex();const d=stratDecision108(),k=S.mode==='quick'?S.side+(S.role+1):turn(S.picks),rows=k&&!S.picks[k]?draftCandidates106(S.picks,k):[];return {state:cp(S),d,brief:stratBrief(),rank:rows.map(x=>[x.n,x.rawScore,x.parts]),examples:rows.slice(0,3).map(x=>({detail:candidate115(x),html:pickExplanation106(x)})),bans:banDetails106()}}"""
    # Red already recorded Lee Sin jungle; reserving an additional jungle role is invalid.
    invalid={'mode':'draft','side':'R','slot':5,'role':1,'depth':0,'picks':{'B1':{'n':'Shen','r':-1},'R1':{'n':'Malphite','r':-1},'R2':{'n':'Lee Sin','r':1}}}
    for page in pages:
        ck(page.evaluate("""x=>{try{validateState({...cp(DEFAULT),...x});return false}catch(e){return e.message.includes('Không có phân bổ role hợp lệ')}}""",invalid),'duplicate reserved jungle rejected')
    for i,x in enumerate(cases):
        print('INTEGRITY CASE',i,json.dumps({k:v for k,v in x.items() if k in ('mode','side','role','slot','picks','buildMode')},ensure_ascii=False),flush=True)
        left,right=[page.evaluate(snapshot,x) for page in pages]
        ck(left==right,'exact public decision and candidate parity '+str(i))
        for tab in ('draft','build','play','data'):
            values=[]
            for page in pages:
                page.evaluate('(t)=>{S.tab=t;render()}',tab)
                values.append(page.locator('#app').inner_html())
            ck(values[0]==values[1],'exact current DOM parity '+str(i)+' '+tab)
            body=p.locator('#app').inner_text()
            ck('Lỗi hiển thị' not in body and not any(z in body for z in ('Giải thích index','Raw index','Team DNA','Meta coverage','Damage simulator','DPS simulator','TTK simulator','Structured Cast')),'scope '+str(i)+' '+tab)
            dom=p.evaluate("""()=>({nav:[...document.querySelectorAll('.nav')].map(x=>x.dataset.value),active:[...document.querySelectorAll('#app iframe,#app object,#app embed,#app script,#app [src],#app [srcset],#app [action],#app [formaction],#app [ping]')].map(x=>x.outerHTML.slice(0,200)),links:[...document.querySelectorAll('#app a[href]')].map(x=>({href:x.getAttribute('href'),target:x.target,rel:x.rel})),actions:[...document.querySelectorAll('#app [data-act],#app [data-strat],#app [data-kb-act]')].map(x=>x.dataset.act||x.dataset.strat||x.dataset.kbAct)})""")
            ck(dom['nav']==['draft','build','play','data'] and not dom['active'],'approved navigation and no active remote content '+str(i)+' '+tab)
            ck(all(z['href'].startswith('https://') and z['target']=='_blank' and 'noopener' in z['rel'] for z in dom['links']),'citation links only '+str(i)+' '+tab)
            observed_actions.update(dom['actions']);observed_surfaces.add(tab)
            if right['d'] and tab!='data':
                el=p.locator('[data-synthesis1c]')
                ck(el.count()==1,'single selected synthesis '+str(i)+' '+tab)
                ck(right['d']['q']['synthesis']['setup'] in el.inner_text(),'same setup from decision '+str(i)+' '+tab)
            if right['d'] and not right['d']['c']['complete']:
                ck(right['d']['q']['phase'] is None,'no confirmed phase in partial/flex '+str(i)+' '+tab)
    # Real edit, not merely a state replacement: removal must invalidate all rendered decision surfaces.
    p.evaluate("""()=>{S=validateState({...cp(DEFAULT),mode:'quick',side:'B',role:1,depth:0,picks:{B2:{n:'Master Yi',r:1},R1:{n:'Jax',r:0},R2:{n:'Kindred',r:1}}});reindex();render()}""")
    p.locator('[data-cp-clear="pick:R1"]').click()
    ck(p.evaluate("!stratDecision108().q.synthesis.primary.some(g=>g.names.includes('Jax'))"),'removed enemy invalidates synthesis')
    p.locator('[data-cp-clear="pick:B2"]').click()
    ck(p.evaluate('stratDecision108()===null&&stratBrief()===""'),'own removal invalidates build and export')
    for tab in ('build','play'):
        p.locator('.nav[data-value="'+tab+'"]').click()
        ck('Chọn tướng của bạn' in p.locator('#app').inner_text() and p.locator('[data-synthesis1c]').count()==0,'own removal guard '+tab)
    coverage=cdp.send('Profiler.takePreciseCoverage')['result'];cdp.send('Profiler.stopPreciseCoverage')
    counts=Counter()
    for script in coverage:
        for f in script['functions']:
            if f['functionName']:counts[f['functionName']]+=f['ranges'][0]['count']
    for name in ('stratDecision108','planContext1c','planBase1c','candidateContext1c','candidate115','render','stratBuild','stratBrief'):
        ck(counts[name]>0,'observed execution '+name)
    ck(not errors,'no JS errors');ck(not requests,'offline');browser.close()
report={'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'baselineSha256':hashlib.sha256(old.read_bytes()).hexdigest(),'cases':len(cases),'checks':len(checks),'passed':checks,'observedActions':sorted(observed_actions),'observedSurfaces':sorted(observed_surfaces),'inventory':[{**x,'observedCalls':counts[x['name']]} for x in inventory],'pageErrors':errors,'httpRequests':requests,'scope':'Exact parity and semantic controls for sampled current UI; dynamic coverage is observed reachability only. Unobserved helpers are not proven dead.'}
Path('/tmp/integrity.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({**report,'passed':len(checks),'inventory':{'namedFunctions':len(inventory),'observed':sum(counts[x['name']]>0 for x in inventory),'notObserved':[x['name'] for x in inventory if counts[x['name']]==0]}},ensure_ascii=False))
