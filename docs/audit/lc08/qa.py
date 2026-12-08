import json, subprocess, hashlib, sys, math
from pathlib import Path
R=Path(__file__).resolve().parents[3]
P=R/'docs/audit/lc08'
BASE='e10d6b4d597704f0448e3d539d6dab0be9779d38'
def git(*args): return subprocess.check_output(['git',*args],cwd=R,text=True).strip()
def require(x,msg):
    if not x: raise ValueError(msg)
def read(p): return json.loads(p.read_text())
idx=read(P/'EVIDENCE_INDEX.json')
hist=read(P/'trace.json')
require(git('rev-parse',BASE+':strategy')==git('rev-parse','HEAD:strategy'),'strategy changed')
require(all(p.startswith('docs/audit/lc08/') or p in ('.github/workflows/lc08-trace.yml','docs/ACTIVE_DEVELOPMENT_PLAN.md') for p in git('diff','--name-only',BASE,'HEAD').splitlines()),'unexpected path')
require((R/'docs/ACTIVE_DEVELOPMENT_PLAN.md').read_text().startswith(git('show',BASE+':docs/ACTIVE_DEVELOPMENT_PLAN.md')+'\n'),'historical plan changed')
require(hashlib.sha256((R/'strategy/Rift_Strategist_v1c_internal.html').read_bytes()).hexdigest()==idx['product']['sha256'],'artifact mismatch')
require(not idx['releaseAuthorized'] and not idx['productAcceptance'],'authorization')
for e in idx['evidence']:
    git('cat-file','-e',e['ref']+':'+e['path'])
ids={'H02','H04','H05','D02-0','D02-1','D04-0','D04-1','D04-3','D05-0','D05-1','D05-4'}
def validate(rows):
    require(len(rows)==11 and {r['case'] for r in rows}==ids,'case identity')
    result={}
    for row in rows:
        ts=row['trace']
        require(len(ts)==4 and {(x['side'],x['weight']) for x in ts}=={(s,w) for s in ('B','R') for w in (0,30)},'observation identity')
        by={(x['side'],x['weight']):x for x in ts}
        for x in ts:
            require(all(math.isfinite(v) for v in [x['relativeGain'],x['metaDelta'],x['residual'],*x['partDeltas'].values(),*x['utilityGroupDeltas'].values()]),'nonfinite')
            require(abs(sum(x['partDeltas'].values())-x['relativeGain'])<1e-7,'parts')
            require(abs(sum(x['utilityGroupDeltas'].values())+x['metaDelta']-x['partDeltas']['utility'])<1e-7,'groups')
            require(abs(x['residual'])<1e-7,'residual')
        for w in (0,30):
            require(abs(by['B',w]['relativeGain']-by['R',w]['relativeGain'])<1e-7,'side asymmetry')
        result[row['case']]=by['B',0]['relativeGain']
    return result
prior=validate(hist['cases'])
if len(sys.argv)>1:
    out=Path(sys.argv[1]); rows=[]; details=[]
    for n in ('editorial','holdout','diagnostics'):
        d=read(out/(n+'.json'))
        require(d['sha256']==idx['product']['sha256'] and not d['pageErrors'] and not d['httpRequests'],'report identity/errors')
        fixture={'editorial':'decision_quality_cases.json','holdout':'decision_quality_holdout.json','diagnostics':'decision_quality_debt_diagnostics.json'}[n]
        require(d['fixtureSha256']==hashlib.sha256((R/'strategy/v1c/qa'/fixture).read_bytes()).hexdigest(),'fixture digest')
        for r in d['records']:
            if r['id'] not in ids: continue
            v=r['versions']['v1c']
            require(v['status']=='FAIL','unexpected historical outcome; investigate')
            rows.append({'case':r['id'],'trace':[{'side':x['side'],'weight':x['weight'],**x['trace']} for x in v['results']]})
            details.append(r)
    fresh=validate(rows)
    require(all(abs(fresh[k]-prior[k])<1e-7 for k in ids),'historical attribution drift')
    (out/'attribution.json').write_text(json.dumps({'commit':git('rev-parse','HEAD'),'historical':prior,'fresh':fresh,'records':details,'status':'TRACE_REPRODUCED_NOT_SEMANTIC_ACCEPTANCE'},indent=2)+'\n')
print(json.dumps({'commit':git('rev-parse','HEAD'),'cases':prior,'historicalObservations':44,'freshTraceChecked':len(sys.argv)>1,'releaseAuthorized':False},sort_keys=True))
