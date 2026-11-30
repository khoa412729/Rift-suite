"""Checkpoint 13: evaluate predeclared decision hypotheses, retain every failure.
No predicates call the production ranking or plan implementation to derive expected answers.
Report mode records hypothesis failures; --enforce fails if any current hypothesis fails.
Invalid fixtures and runtime errors always fail. No empirical efficacy certification.
"""
from pathlib import Path
import argparse, hashlib, json
from collections import Counter
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser()
parser.add_argument('baseline',type=Path);parser.add_argument('candidate',type=Path)
parser.add_argument('--enforce',action='store_true')
parser.add_argument('--trace',action='store_true',help='Record exact rank contribution changes without changing scoring or acceptance')
parser.add_argument('--fixture',type=Path,default=Path(__file__).parent/'qa'/'decision_quality_cases.json')
parser.add_argument('--out',type=Path,default=Path('/tmp/decision-quality.json'))
args=parser.parse_args()
fixture_path=args.fixture
fixture=json.loads(fixture_path.read_text())
ids=[c['id'] for c in fixture['cases']]
if not ids or len(ids)!=len(set(ids)):raise ValueError('Empty fixture or duplicate case IDs')
errors=[];requests=[];records=[]
shim='<script>Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});</script>'
rank_js="""x=>{const other=opp(x.side),picks={};for(const [r,n] of Object.entries(x.a))picks[x.side+(+r+1)]={n,r:+r};for(const [r,n] of Object.entries(x.e))picks[other+(+r+1)]={n,r:+r};S=validateState({...cp(DEFAULT),mode:'quick',side:x.side,role:x.r,depth:0,weight:x.weight,picks,pool:{},bans:[],onlyPool:false,plans:{}});reindex();if(JSON.stringify(S.picks)!==JSON.stringify(picks))throw Error('state changed during validation');const rs=draftCandidates106(S.picks,x.side+(x.r+1));const pick=n=>{const i=rs.findIndex(z=>z.n===n);if(i<0)throw Error('candidate not legal: '+n);const z=rs[i];return {name:n,rank:i+1,raw:z.rawScore,kind:z.kind,groups:z.groups,parts:z.parts,reasons:z.reasons||[],fit:z.fit,meta:z.meta,coverage:z.coverage,blindExposure:z.blindExposure,danger:(z.danger||[]).slice(0,3),profile:z.profile?{k:z.profile.k,p:z.profile.p,v:z.profile.v,mix:z.profile.mix}:null}};return {subject:pick(x.subject),comparison:pick(x.comparison),top5:rs.slice(0,5).map(z=>z.n),count:rs.length}}"""
plan_js="""x=>{const other=opp(x.side),picks={[x.side+(x.r+1)]:{n:x.n,r:x.r}};for(const [r,n] of Object.entries(x.a))picks[x.side+(+r+1)]={n,r:+r};for(const [r,n] of Object.entries(x.e))picks[other+(+r+1)]={n,r:+r};S=validateState({...cp(DEFAULT),mode:'quick',side:x.side,role:x.r,depth:0,picks,plans:x.plans||{},buildMode:'adaptive',weight:30});reindex();if(JSON.stringify(S.picks)!==JSON.stringify(picks))throw Error('state changed during validation');const d=stratDecision108();if(!d)throw Error('no decision');return {c:d.c,b:d.b,q:d.q,alerts:d.alerts,itemCapabilities:d.itemCapabilities||[],brief:stratBrief(),order:d.order}}"""
# Audit raw score contributions independently of the runtime calculation.
def trace_rank(control,test,weight):
    w=weight/100
    names=('subject','comparison')
    def delta(getter):
        return (getter(test['subject'])-getter(test['comparison']))-(getter(control['subject'])-getter(control['comparison']))
    samples=[z[k] for z in (control,test) for k in names]
    partkeys=sorted({key for z in samples for key in z['parts']})
    groupkeys=sorted({key for z in samples for key in z['groups']})
    for z in samples:
        if abs(sum(z['parts'].values())-z['raw'])>1e-7:raise ValueError('Raw score does not reconcile: '+z['name'])
        if abs(sum(z['groups'].values())-z['fit'])>1e-7:raise ValueError('Fit groups do not reconcile: '+z['name'])
        if abs(z['parts']['utility']-(w*z['meta']+(1-w)*z['fit']))>1e-7:raise ValueError('Utility does not reconcile: '+z['name'])
    parts={k:delta(lambda z:z['parts'].get(k,0)) for k in partkeys}
    groups={k:(1-w)*delta(lambda z:z['groups'].get(k,0)) for k in groupkeys}
    meta=w*delta(lambda z:z['meta'])
    gain=delta(lambda z:z['raw'])
    if abs(sum(parts.values())-gain)>1e-7 or abs(sum(groups.values())+meta-parts['utility'])>1e-7:raise ValueError('Contribution delta does not reconcile')
    return {'relativeGain':gain,'partDeltas':parts,'utilityGroupDeltas':groups,'metaDelta':meta,'residual':gain-sum(parts.values())}
missing=object()
def get(d,path):
    for key in path.split('.'):
        if not isinstance(d,dict) or key not in d:return missing
        d=d[key]
    return d
def predicate(actual,rule):
    if actual is missing:return False
    v=rule['value'];op=rule['op']
    if op=='eq':return actual==v
    if op=='ne':return actual!=v
    if op=='max_len':return isinstance(actual,list) and len(actual)<=v
    if op=='some_field':return isinstance(actual,list) and any(isinstance(x,dict) and x.get(rule['field'])==v for x in actual)
    if op=='no_field':return isinstance(actual,list) and all(isinstance(x,dict) and x.get(rule['field'])!=v for x in actual)
    if op=='some_text':return isinstance(actual,list) and any(isinstance(x,dict) and v.casefold() in str(x.get(rule['field'],'')).casefold() for x in actual)
    if op=='not_contains':return isinstance(actual,str) and all(s.casefold() not in actual.casefold() for s in v)
    if op=='contains_any':return isinstance(actual,str) and any(s.casefold() in actual.casefold() for s in v)
    raise ValueError(op)
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);pages={}
    for key,f in [('v1b',args.baseline),('v1c',args.candidate)]:
        p=browser.new_page(viewport={'width':390,'height':844})
        p.on('pageerror',lambda e,k=key:errors.append({'version':k,'error':str(e)}))
        p.on('request',lambda r,k=key:requests.append({'version':k,'url':r.url}) if r.url.startswith(('http://','https://')) else None)
        p.set_content(f.read_text().replace('<head>','<head>'+shim,1));pages[key]=p
    for case in fixture['cases']:
        row={k:case[k] for k in ('id','category','type','rationale')};row['versions']={}
        for version,p in pages.items():
            results=[]
            for side in ('B','R'):
                if case['type']=='rank':
                    for weight in (0,30):
                        try:
                            def evaluate(ctx):
                                return p.evaluate(rank_js,{'side':side,'r':case['role'],'a':ctx['allies'],'e':ctx['enemies'],'weight':weight,'subject':case['subject'],'comparison':case['comparison']})
                            control,test=evaluate(case['control']),evaluate(case['test'])
                            margin=lambda z:z['subject']['raw']-z['comparison']['raw']
                            gain=margin(test)-margin(control)
                            status='PASS' if (margin(test)>1e-8 if case['criterion']=='subject_ahead' else gain>1e-8) else 'FAIL'
                            results.append({'side':side,'weight':weight,'status':status,'control':control,'test':test,'controlMargin':margin(control),'testMargin':margin(test),'relativeGain':gain,**({'trace':trace_rank(control,test,weight)} if args.trace and version=='v1c' else {})})
                        except Exception as exc:results.append({'side':side,'weight':weight,'status':'INVALID','error':str(exc)})
                else:
                    try:
                        d=p.evaluate(plan_js,{'side':side,'r':case['role'],'n':case['champion'],'a':case['allies'],'e':case['enemies'],'plans':case.get('plans',{})})
                        checks=[]
                        for rule in case['checks']:
                            if rule.get('v1cOnly') and version=='v1b':continue
                            actual=get(d,rule['path'])
                            checks.append({'rule':rule,'status':'PASS' if predicate(actual,rule) else 'FAIL','actual':None if actual is missing else actual,'missing':actual is missing})
                        status='NA' if not checks else 'PASS' if all(x['status']=='PASS' for x in checks) else 'FAIL'
                        results.append({'side':side,'status':status,'checks':checks,'actual':{'plan':d['b'].get('plan'),'core':d['q'].get('core'),'mission':d['q'].get('mission'),'engage':d['q'].get('engage'),'engageType':d['q'].get('engageType'),'style':d['q'].get('style'),'macro':d['q'].get('macroBranches'),'synthesis':d['q'].get('synthesis')}})
                    except Exception as exc:results.append({'side':side,'status':'INVALID','error':str(exc)})
            status='INVALID' if any(x['status']=='INVALID' for x in results) else 'FAIL' if any(x['status']=='FAIL' for x in results) else 'PASS' if any(x['status']=='PASS' for x in results) else 'NA'
            row['versions'][version]={'status':status,'results':results}
        records.append(row)
    browser.close()
summary={v:dict(Counter(r['versions'][v]['status'] for r in records)) for v in pages}
by_category={c:dict(Counter(r['versions']['v1c']['status'] for r in records if r['category']==c)) for c in sorted({r['category'] for r in records})}
report={'fixtureSha256':hashlib.sha256(fixture_path.read_bytes()).hexdigest(),'baselineSha256':hashlib.sha256(args.baseline.read_bytes()).hexdigest(),'sha256':hashlib.sha256(args.candidate.read_bytes()).hexdigest(),'scope':fixture['scope'],'caseCount':len(records),'summary':summary,'candidateByCategory':by_category,'qualityStatus':'NOT_MET' if summary['v1c'].get('FAIL') or summary['v1c'].get('INVALID') else 'HYPOTHESES_MET_NOT_EMPIRICAL','records':records,'pageErrors':errors,'httpRequests':requests}
args.out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='records'},ensure_ascii=False))
for row in records:
    v=row['versions']['v1c'];print(row['id'],row['category'],row['versions']['v1b']['status'],'->',v['status'])
    if row['type']=='rank':
        if args.trace:
            print(json.dumps({'case':row['id'],'trace':[{'side':x['side'],'weight':x['weight'],**x['trace']} for x in v['results'] if 'trace' in x]},ensure_ascii=False))
        print(json.dumps([{'side':x['side'],'weight':x['weight'],'status':x['status'],'margin':x.get('testMargin'),'gain':x.get('relativeGain'),'error':x.get('error')} for x in v['results']],ensure_ascii=False))
    else:
        for x in v['results']:
            if x['status']=='INVALID':print(x['error'])
            for c in x.get('checks',[]):
                if c['status']=='FAIL':print(json.dumps({'side':x['side'],'rule':c['rule'],'actual':c['actual'],'missing':c['missing']},ensure_ascii=False))
if errors or requests or any(summary[v].get('INVALID') for v in summary):raise SystemExit(2)
if args.enforce and summary['v1c'].get('FAIL'):raise SystemExit(1)
