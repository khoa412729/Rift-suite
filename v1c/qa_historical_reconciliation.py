"""Version-aware regression reconciliation, using frozen data and an independent Python projection.
Historical raw failures remain immutable. This audit compares current behavior to the immediate
v1b DQ baseline, NOT an obsolete earlier score function. No measured strategic efficacy.
"""
from pathlib import Path
from collections import Counter
import ast, hashlib, io, json, zipfile, sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
old,new=map(Path,sys.argv[1:3])
out=Path('/tmp/historical-reconciliation.json')
sha=lambda b:hashlib.sha256(b).hexdigest()
archive=json.loads((root/'archives/index.json').read_text())[0]
payload=b''.join((root/x).read_bytes() for x in archive['parts'])
assert len(payload)==archive['bytes'] and sha(payload)==archive['sha256'],'frozen archive integrity'
recovered=[]
def inspect_zip(data,scope='',depth=0):
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        assert z.testzip() is None,'archive CRC failure'
        for name in z.namelist():
            base=Path(name).name
            if base in {'qa112.py','qa115.py','qa116.py','qa112_completion.py','qa116_completion.py'}:
                raw=z.read(name);recovered.append({'path':scope+name,'sha256':sha(raw),'source':raw.decode('utf-8')})
            elif depth<2 and base.endswith('.zip') and z.getinfo(name).file_size<35_000_000:
                inspect_zip(z.read(name),scope+name+'!/',depth+1)
inspect_zip(payload)
for x in recovered:print('RECOVERED',x['path'],x['sha256'])
# Select the exact v1b archived legacy comparator source, not a rewritten replica.
def archived(name):
    matches=[x for x in recovered if x['path']=='dev/legacy_regression/'+name]
    assert len(matches)==1,'missing original comparator '+name
    return ast.parse(matches[0]['source'])
def literal_assignment(name,variable):
    matches=[node.value.value for node in ast.walk(archived(name)) if isinstance(node,ast.Assign) and isinstance(node.value,ast.Constant) and isinstance(node.value.value,str) and any(isinstance(t,ast.Name) and t.id==variable for t in node.targets)]
    assert len(matches)==1,'missing original JS '+name+' '+variable
    return matches[0]
original_js={'qa112':literal_assignment('qa112.py','js'),'qa116':literal_assignment('qa116.py','ranking')}
# Recover the original QA115 targeted JS expression without altering its assertions.
targets=[node.value.args[0].value for node in ast.walk(archived('qa115.py')) if isinstance(node,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='targeted' for t in node.targets) and isinstance(node.value,ast.Call) and isinstance(node.value.args[0],ast.Constant)]
assert len(targets)==1,'missing QA115 targeted expression'
historical_runs={}
errors=[];requests=[];failures=[];counts=Counter();rank_diffs=[]
shim='<script>Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});</script>'
matrix_js="""()=>{const out={};for(const n of NAMES)for(const o of NAMES){if(n===o)continue;for(const side of ['ally','enemy']){const a=side==='ally'?[n,o]:[n],e=side==='enemy'?[o]:[];out[JSON.stringify([n,o,side])]={exact:strategicEvidence113(n,a,e),rows:interactions115(n,a,e)};}}return out}"""
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);pages=[]
    for f in (old,new):
        p=browser.new_page(viewport={'width':390,'height':844});p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
        p.set_content(f.read_text().replace('<head>','<head>'+shim,1));pages.append(p)
    a,p=pages
    frozen=a.evaluate('()=>({names:NAMES,tag:TAG,group:KN115,exact:EVIDENCE113,tips:RULE_TIPS115})')
    assert frozen==p.evaluate('()=>({names:NAMES,tag:TAG,group:KN115,exact:EVIDENCE113,tips:RULE_TIPS115})'),'legacy inputs differ'
    base,current=[page.evaluate(matrix_js) for page in pages]
    rules=json.loads((root/'v1c/research/interaction_rules.json').read_text())['rules']
    tags={k:set(v.split('|')) if isinstance(v,str) else set(v) for k,v in frozen['tag'].items()}
    def match(n,signals,any_=False):
        return (any if any_ else all)(n in tags[k] for k in signals)
    def exact(n,o,side):
        result=[]
        for r in frozen['exact']['rows']:
            if (r['a'],r['b']) not in ((n,o),(o,n)):continue
            if (r['kind']=='synergy')!=(side=='ally'):continue
            result.append({'id':r['id'],'other':o,'kind':'synergy' if side=='ally' else 'counter' if r['a']==n else 'risk','advice':r['aAdvice'] if r['a']==n else r['bAdvice'],'sources':r['sources']})
        return sorted(result,key=lambda x:({'risk':0,'counter':1,'synergy':2}[x['kind']],x['id']))
    def group(n,o,side):
        result=None
        for r in frozen['group']['rules']:
            if r['side']!=side or n in r['exclude'] or o in r['exclude']:continue
            providers=set(r['providers']);targets=set(frozen['group']['sets'][r['target']])
            target=n in targets and o in providers
            provider=n in providers and o in targets and not(side=='enemy' and target)
            if not (target or provider):continue
            actor=n if provider else o;direction='provider' if provider else 'target'
            tip=frozen['tips'].get(r['id'],{}).get(actor,{}).get(direction)
            row={'id':r['id'],'other':o,'kind':'synergy' if side=='ally' else 'counter' if provider else 'risk','provider':actor,'advice':tip or r[direction+'Advice'],'basis':r.get('providerSources',{}).get(actor) or r['basis'],'priority':r['priority']}
            if result is None or (row['priority'],row['kind']=='risk')>(result['priority'],result['kind']=='risk'):result=row
        return result
    def fallback(n,o,side):
        result=None
        for r in rules:
            if r['side']!=side:continue
            provider=match(n,r['provider']) and match(o,r['target'],r.get('anyTarget',False))
            target=match(o,r['provider']) and match(n,r['target'],r.get('anyTarget',False))
            if not(provider or target):continue
            provider=provider and not(side=='enemy' and target)
            row={'id':r['id'],'other':o,'kind':'synergy' if side=='ally' else 'counter' if provider else 'risk','provider':n if provider else o,'advice':r['providerAdvice' if provider else 'targetAdvice'],'basis':['baseline','curated'],'priority':r['priority'],'evidenceLevel':'E2','inputLevel':'E1','patch':'7.3g','rankEffect':'none'}
            if result is None or (row['kind']=='risk',row['priority'])>(result['kind']=='risk',result['priority']):result=row
        return result
    assert set(base)==set(current) and len(base)==143*142*2
    for key in base:
        n,o,side=json.loads(key);ex=exact(n,o,side);gr=None if ex else group(n,o,side);fb=None if ex or gr else fallback(n,o,side)
        expected_old={'exact':ex,'rows':[gr] if gr else []}
        expected_new={'exact':ex,'rows':[gr or fb] if gr or fb else []}
        counts['orderedContexts']+=1;counts[side+'_exact' if ex else side+'_group' if gr else side+'_fallback' if fb else side+'_absent']+=1
        if base[key]!=expected_old or current[key]!=expected_new:failures.append({'pair':[n,o,side],'oldExpected':expected_old,'oldObserved':base[key],'newExpected':expected_new,'newObserved':current[key]})
    # 40 new deterministic snapshots, with ban lists, candidate order, score ledger and bounded lookahead.
    fixtures=a.evaluate("""()=>{let seed=1401;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);const sample=xs=>xs[Math.floor(rand()*xs.length)];let out=[];for(let i=0;i<40;i++){const mode=i<25?'quick':'draft',picks={},used=new Set();let side=i%2?'R':'B',role=i%5,slot=role+1;const add=k=>{const r=+k[1]-1,n=sample(NAMES.filter(n=>roles(n).includes(r)&&!used.has(n)));picks[k]={n,r};used.add(n)};if(mode==='quick'){if(i>=5)for(const s of ['B','R'])for(let j=1;j<=5;j++){if(s===side&&j===role+1||rand()<.45)continue;add(s+j)}}else{const num=(i-25)%9;for(const k of ORDER.slice(0,num))add(k);const k=ORDER[num];side=k[0];slot=+k[1];role=slot-1}const candidates=NAMES.filter(n=>roles(n).includes(role)&&!used.has(n));const pool=i%4===0?Object.fromEntries(candidates.slice(0,4).map((n,j)=>[n,1+j%3])):{};const bans=[];for(let j=0;j<i%3;j++){const n=sample(NAMES.filter(n=>!used.has(n)&&!pool[n]));used.add(n);bans.push({n,s:j%2?'R':'B'})}out.push({mode,picks,side,role,slot,bans,pool,onlyPool:mode==='quick'&&i%8===0,weight:[0,30,100][i%3],depth:mode==='draft'?i%3:0})}return out}""")
    snapshot="""x=>{S=validateState({...cp(DEFAULT),...x});reindex();const k=S.mode==='quick'?S.side+(S.role+1):turn(S.picks);const rows=S.mode==='quick'?draftCandidates106(S.picks,k):recommend(S.picks);return {k,rows:rows.map(z=>({n:z.n,r:z.r,lockR:z.lockR,raw:z.rawScore,final:z.finalRaw??null,score:z.score,parts:z.parts,groups:z.groups,line:z.line||[],nodes:z.nodes??null})),bans:banDetails106(),topBans:banRank()}}"""
    for i,f in enumerate(fixtures):
        left,right=[page.evaluate(snapshot,f) for page in pages]
        counts['rankSnapshots']+=1;counts['rankRows']+=len(right['rows']);counts['banRows']+=len(right['bans'])
        if left!=right:rank_diffs.append({'index':i,'fixture':f,'baseline':left,'candidate':right})
    for name,js in original_js.items():
        left,right=[page.evaluate(js) for page in pages]
        historical_runs[name]={'identical':left==right,'contexts':len(right if name=='qa112' else right['out']),'baseline':left,'candidate':right}
        if left!=right:rank_diffs.append({'index':name,'baseline':left,'candidate':right})
    # Original positive/negative targeted QA115 also runs on the current candidate.
    # Its current-target assertions may reveal a semantic regression; never discard the result.
    try:
        z=p.evaluate(targets[0])
        historical_runs['qa115_targeted']={'status':'PASS','actual':z}
    except Exception as exc:
        historical_runs['qa115_targeted']={'status':'FAIL','error':str(exc)}
    browser.close()
report={'sha256':sha(new.read_bytes()),'baselineSha256':sha(old.read_bytes()),'archiveSha256':sha(payload),'recoveredScripts':recovered,'historicalRuns':historical_runs,'counts':dict(counts),'pairFailures':failures,'rankingDiffs':rank_diffs,'pageErrors':errors,'httpRequests':requests,'scope':'Independent projection of exact/group/fallback eligibility and precedence from frozen baseline inputs; 40 new rank/ban snapshots vs immediate v1b DQ. Historical raw logs remain unchanged, not a claim old exact contracts passed.'}
out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({**report,'recoveredScripts':[{k:v for k,v in x.items() if k!='source'} for x in recovered],'pairFailures':failures[:5],'rankingDiffs':[x['index'] for x in rank_diffs],'historicalRuns':{k:{a:b for a,b in v.items() if a not in ('baseline','candidate','actual')} for k,v in historical_runs.items()}},ensure_ascii=False))
if failures or rank_diffs or errors or requests or historical_runs['qa115_targeted']['status']!='PASS':raise SystemExit(1)
