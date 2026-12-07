"""Fixed decision-context controls from the v1c uncertainty and resource contracts.
No claim of measured matchup efficacy; expected behavior specified independently of candidate output.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import hashlib,json,sys
f=Path(sys.argv[1]);checks=[];errors=[];requests=[]
def ck(ok,msg):
    assert ok,msg
    checks.append(msg)
def picks(names,roles):
    return {side+str(i+1):{'n':n,'r':roles[side][i]} for side,ns in names.items() for i,n in enumerate(ns) if n}
flex={'mode':'draft','side':'B','slot':2,'role':1,'depth':0,'picks':picks(
    {'B':['Shen','Master Yi','Ahri','Ashe','Gragas'],'R':['Malphite','Lee Sin','Orianna','Jinx','Nautilus']},
    {'B':[-1,1,2,3,-1],'R':[-1,1,2,3,-1]})}
resource={'mode':'draft','side':'B','slot':1,'role':0,'depth':0,'picks':picks(
    {'B':['Shen','Gragas','Sylas','Ashe','Lulu'],'R':['Gnar','Diana','Brand','Jinx','Lux']},
    {'B':[0,-1,-1,3,4],'R':[0,1,2,3,4]})}
uncertain={'mode':'draft','side':'B','slot':1,'role':0,'depth':0,'picks':picks(
    {'B':['Shen','Gragas','Sylas','Ashe','Lulu'],'R':['Malphite','Diana','Orianna','Jinx','Nautilus']},
    {'B':[0,-1,-1,3,4],'R':[-1,1,2,3,-1]})}
with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=b.new_page(viewport={'width':390,'height':844})
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
    p.set_content(f.read_text().replace('<head>','<head><script>Object.defineProperty(window,"localStorage",{value:{getItem(){return null},setItem(){},removeItem(){}}});</script>',1))
    def setup(x):
        return p.evaluate("""x=>{S=validateState({...cp(DEFAULT),...x});reindex();const d=stratDecision108();const c=d.c;return {c,q:d.q,b:d.b,brief:stratBrief(),header:stratHead(c,'BUILD'),damage:damageSignals1b(c),resourceReady:resourceDamageReady1c(c),base:base105(c,choice105(c.n,S.role,c.a,c.e,S.buildMode)),roles:{...solve(S.picks,'B',false).best,...solve(S.picks,'R',false).best}}}""",x)
    d=setup(flex)
    ck(not d['c']['fixed'] and d['c']['knownE'][1]=='Lee Sin','unrelated role flex fixture')
    ck('vs Lee Sin' in d['header'],'known lane not hidden by unrelated flex')
    for tab in ('build','play'):
        p.evaluate('(t)=>{S.tab=t;render()}',tab)
        ck('vs Lee Sin' in p.locator('.compact-head7').inner_text(),tab+' header same known lane')
    ck(not d['q']['phase'] and not d['q']['strong'],'team-level phase remains provisional')
    # Remove the opponent in a valid quick draft; stale lane names must disappear.
    empty=setup({'mode':'quick','side':'B','role':1,'depth':0,'picks':{'B2':{'n':'Master Yi','r':1}}})
    ck('Matchup chưa xác định' in empty['header'] and 'Lee Sin' not in empty['header'],'unknown lane abstains')
    ck(not empty['q']['threats'],'deleted threats do not persist')
    # Three certain AP families with unresolved ally roles must not be discarded.
    d=setup(resource)
    ck(not d['c']['fixed'] and set(d['damage']['ap'])=={'Diana','Brand','Lux'},'three certain AP families under ally flex')
    ck(d['resourceReady'],'certain damage threshold survives flex')
    resolved={**resource,'picks':{k:{**v,'r':d['roles'][k]} for k,v in resource['picks'].items()}}
    e=setup(resolved)
    ck(e['c']['fixed'] and d['base']['items']==e['base']['items'],'resource baseline items stable after unrelated role resolution')
    ck(d['base']['resourceNote']==e['base']['resourceNote'],'resource explanation parity')
    ck(d['b']['items'][:2]==e['b']['items'][:2],'core unchanged under role resolution')
    u=setup(uncertain)
    ck(not u['c']['fixed'] and len(u['damage']['ap'])<3 and not u['resourceReady'],'insufficient certain AP does not activate threshold')
    # Positive/negative controls on the actual helper, not a duplicated implementation.
    ctl=p.evaluate("""()=>{const make=()=>['Heartsteel','Sunfire Aegis','Frozen Heart','Unending Despair','Thornmail'];const run=(e,adaptive,fixed)=>{const items=make(),note=resourceItems111('Shen',items,null,e,adaptive,fixed);return {items,note,legal:items.every((x,i)=>KDB.items[x]&&compatible(x,items.filter((_,j)=>j!==i)))};};return {ap:run(['Gnar','Diana','Brand','Jinx','Lux'],true,true),autos:run(['Jax','Master Yi','Ahri','Jinx','Lulu'],true,false),base:run(['Gnar','Diana','Brand','Jinx','Lux'],false,true)};}""")
    ck(ctl['ap']['items'][2]=='Force of Nature' and ctl['ap']['legal'],'confirmed AP replacement legal')
    ck(ctl['autos']['items'][2]=='Frozen Heart' and 'mana không có giá trị' in ctl['autos']['note'],'auto-heavy aura exception conditional')
    ck(ctl['base']['items'][2]!='Force of Nature' and ctl['base']['legal'],'base mode not forced by adaptive AP signal')
    for x in (d,e,u,empty):
        ck(p.evaluate("b=>validateRunes(b.rune,b.minor)&&b.items.length===5&&b.items.every((x,i)=>compatible(x,b.items.filter((_,j)=>i!==j)))&&b.changes.length<=1",x['b']),'decision legality and adaptive change limit')
    ck(not errors,'no JS errors')
    ck(not requests,'offline')
    b.close()
result={'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'checks':len(checks),'passed':checks,'pageErrors':errors,'httpRequests':requests}
print(json.dumps(result,ensure_ascii=False,indent=2))
