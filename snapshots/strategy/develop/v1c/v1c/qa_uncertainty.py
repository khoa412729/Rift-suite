"""Role-local threat uncertainty: independent feasible-role enumeration, no probability or live inference."""
from pathlib import Path
from itertools import permutations
from playwright.sync_api import sync_playwright
import json,hashlib,sys
old,new=map(Path,sys.argv[1:3]);checks=[];errors=[];requests=[];records=[]
def ck(v,msg):
    assert v,msg
    checks.append(msg)
shim='<script>Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});</script>'
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);pages=[]
    for f in (old,new):
        p=browser.new_page(viewport={'width':390,'height':844})
        p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
        p.set_content(f.read_text().replace('<head>','<head>'+shim,1));pages.append(p)
    a,p=pages
    rolemap=a.evaluate('()=>Object.fromEntries(NAMES.map(n=>[n,roles(n)]))')
    ck(rolemap==p.evaluate('()=>Object.fromEntries(NAMES.map(n=>[n,roles(n)]))'),'role catalog preserved')
    def known(picks,side):
        rows=[(k,v) for k,v in picks.items() if k[0]==side]
        feasible=[rs for rs in permutations(range(5),len(rows)) if all(r in ([v['r']] if v['r']>=0 else rolemap[v['n']]) for (_,v),r in zip(rows,rs))]
        assert feasible
        return [next((v['n'] for i,(_,v) in enumerate(rows) if all(rs[i]==r for rs in feasible)),'') for r in range(5)],len(feasible)
    def make(side,role,ally,enemy,mode='draft'):
        other='R' if side=='B' else 'B'
        picks={s+str(i+1):{'n':n,'r':r} for s,team in ((side,ally),(other,enemy)) for i,(n,r) in enumerate(team) if n}
        return {'mode':mode,'side':side,'role':role,'slot':role+1,'depth':0,'picks':picks}
    # Old singleton threat score without any lane bonus provides a neutral comparator.
    script="""x=>{S=validateState({...cp(DEFAULT),...x});reindex();const d=stratDecision108(),c=d.c;return {c,b:d.b,order:d.order,q:d.q,brief:stratBrief(),neutral:c.e.filter(Boolean).map(n=>threat107({...c,fixed:false,knownE:Array(5).fill(''),e:[n]},d.b,d.q.kind)[0]),scores:banDetails106()}}"""
    for side in ('B','R'):
        other='R' if side=='B' else 'B'
        fixedA=[('Shen',0),('Master Yi',1),('Ahri',2),('Ashe',3),('Gragas',4)]
        fixedE=[('Malphite',0),('Lee Sin',1),('Orianna',2),('Jinx',3),('Nautilus',4)]
        flexA=[(n,-1 if r in (0,4) else r) for n,r in fixedA]
        flexE=[(n,-1 if r in (0,4) else r) for n,r in fixedE]
        cases=[('fixed jungle',make(side,1,fixedA,fixedE)),('unrelated ally flex',make(side,1,flexA,fixedE)),('unrelated enemy flex',make(side,1,fixedA,flexE)),('both flex',make(side,1,flexA,flexE)),('unknown top',make(side,0,[('Garen',0),('Master Yi',1),('Ahri',2),('Ashe',3),('Gragas',4)],flexE)),('partially known duo',make(side,3,flexA,flexE)),('blind own',{'mode':'quick','side':side,'role':1,'depth':0,'picks':{side+'2':{'n':'Master Yi','r':1}}}),('partial fixed',{'mode':'quick','side':side,'role':1,'depth':0,'picks':{side+'2':{'n':'Master Yi','r':1},other+'2':{'n':'Lee Sin','r':1}}})]
        for label,x in cases:
            left,right=[page.evaluate(script,x) for page in pages]
            ka,na=known(x['picks'],side);ke,ne=known(x['picks'],other)
            k=side+' '+label;r=x['role']
            ck(right['c']['knownA']==ka and right['c']['knownE']==ke,k+' exact independent role confirmation')
            ck(right['c']['fixed']==(na==ne==1),k+' fixed flag')
            targets=set(ke[3:] if r>=3 else [ke[r]])-{''}
            expected=[{**z,'v':z['v']+(3 if z['n'] in targets else 0)} for z in left['neutral']]
            # These named fixtures use ASCII names; identical alphabetical tie-breaking.
            expected=sorted(expected,key=lambda z:(-z['v'],z['n']))[:3]
            ck(right['q']['threats']==expected,k+' only confirmed local targets receive existing +3')
            ck(left['b']==right['b'] and left['order']==right['order'] and left['scores']==right['scores'],k+' build/order/ban exact')
            ck({a:b for a,b in left['q'].items() if a!='threats'}=={a:b for a,b in right['q'].items() if a!='threats'},k+' all other plan fields exact')
            if not right['c']['complete']:ck(right['q']['phase'] is None,k+' no complete phase inference')
            if label in ('unrelated ally flex','unrelated enemy flex','both flex'):ck('Lee Sin' in targets and not right['c']['fixed'],k+' confirmed jungle despite unrelated flex')
            if label=='unknown top':ck(not targets,k+' no guessed top bonus')
            if label=='partially known duo':ck(targets=={'Jinx'},k+' confirmed ADC, unknown support')
            if label in ('fixed jungle','blind own','partial fixed'):ck(left['q']['threats']==right['q']['threats'],k+' fixed/blank parity')
            # Current output and export reflect the same final threat list.
            p.evaluate("()=>{S.tab='play';render()}")
            body=p.locator('#app').inner_text()
            ck(all(z['n'] in body and z['n'] in right['brief'] for z in expected),k+' displayed and exported threats')
            records.append({'case':k,'confirmedTargets':sorted(targets),'oldThreats':left['q']['threats'],'newThreats':right['q']['threats'],'changed':left['q']['threats']!=right['q']['threats']})
    # Re-run previous selected flex and then remove opponent through real picker.
    p.evaluate("""()=>{S=validateState({...cp(DEFAULT),mode:'quick',side:'B',role:1,depth:0,picks:{B2:{n:'Master Yi',r:1},R2:{n:'Lee Sin',r:1}}});reindex();render()}""")
    p.locator('[data-cp-clear="pick:R2"]').click()
    ck(p.evaluate("stratDecision108().q.threats.length===0&&!stratBrief().includes('Lee Sin')"),'actual opponent deletion clears local threat')
    ck(not errors,'no JS errors');ck(not requests,'offline');browser.close()
report={'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'baselineSha256':hashlib.sha256(old.read_bytes()).hexdigest(),'cases':len(records),'checks':len(checks),'passed':checks,'changedCases':sum(x['changed'] for x in records),'records':records,'pageErrors':errors,'httpRequests':requests}
Path('/tmp/uncertainty.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='records'},ensure_ascii=False))
