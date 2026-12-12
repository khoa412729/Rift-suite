"""Reproduce observed analytical sweep, not an independent efficacy test."""
import hashlib,itertools,json,subprocess,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parents[3]
P=R/'docs/audit/lc08'
html=R/'strategy/Rift_Strategist_v1c_internal.html'
expect=json.loads((P/'FACTORIAL_OBSERVATIONS.json').read_text())
fixture=json.loads((R/'strategy/v1c/qa/decision_quality_holdout.json').read_text())
assert hashlib.sha256(html.read_bytes()).hexdigest()==expect['artifactSha256']
shim='<script>Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});</script>'
js="""x=>{const other=opp(x.side),picks={};for(const [r,n] of Object.entries(x.a))picks[x.side+(+r+1)]={n,r:+r};for(const [r,n] of Object.entries(x.e))picks[other+(+r+1)]={n,r:+r};S=validateState({...cp(DEFAULT),mode:'quick',side:x.side,role:x.r,depth:0,weight:0,picks,pool:{},bans:[],onlyPool:false,plans:{},buildMode:x.mode});reindex();if(JSON.stringify(S.picks)!==JSON.stringify(picks))throw Error('state changed during validation');const rs=draftCandidates106(S.picks,x.side+(x.r+1));const pick=n=>{const i=rs.findIndex(z=>z.n===n);if(i<0)throw Error('candidate not legal: '+n);const z=rs[i];return {name:n,rank:i+1,raw:z.rawScore,groups:z.groups,parts:z.parts,reasons:z.reasons,profile:{k:z.profile.k,p:z.profile.p,v:z.profile.v}}};return {subject:pick(x.subject),comparison:pick(x.comparison),front:count(Object.values(x.e),'front'),mode:S.buildMode,count:rs.length}}"""
report={'scope':'Chromium set_content/storage shim analytical reproduction only; not native file or physical device acceptance','commit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=R,text=True).strip(),'artifactSha256':expect['artifactSha256'],'observations':[],'errors':[],'requests':[]}
with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    report['browser']=b.version
    p=b.new_page()
    p.on('pageerror',lambda e:report['errors'].append(str(e)))
    p.on('request',lambda r:report['requests'].append(r.url) if r.url.startswith(('http://','https://')) else None)
    p.set_content(html.read_text().replace('<head>','<head>'+shim,1))
    assert p.evaluate('DEFAULT.buildMode')=='adaptive'
    for spec in expect['cases']:
        case=next(c for c in fixture['cases'] if c['id']==spec['id'])
        slots=list(case['control']['enemies'])
        assert slots==spec['slots']
        assert case['control']['allies']==case['test']['allies']
        for mode in ('adaptive','base'):
            known={r[0]:r for r in spec[mode]}
            assert set(known)=={''.join(map(str,bits)) for bits in itertools.product((0,1),repeat=len(slots))}
            for side in ('B','R'):
                for bits in itertools.product((0,1),repeat=len(slots)):
                    key=''.join(map(str,bits))
                    enemies={k:case['test' if bit else 'control']['enemies'][k] for bit,k in zip(bits,slots)}
                    x=p.evaluate(js,{'r':case['role'],'subject':case['subject'],'comparison':case['comparison'],'a':case['control']['allies'],'e':enemies,'mode':mode,'side':side})
                    a,c=x['subject'],x['comparison']
                    actual=[key,x['front'],a['raw'],c['raw'],a['groups']['counter'],c['groups']['counter'],a['groups']['composition'],c['groups']['composition'],a['profile']['p'],c['profile']['p']]
                    for i,(v,e) in enumerate(zip(actual,known[key])):
                        assert (abs(v-e)<1e-7 if isinstance(e,(int,float)) else v==e),(spec['id'],mode,side,key,i,v,e)
                    assert x['mode']==mode
                    for row in (a,c):
                        assert abs(sum(row['parts'].values())-row['raw'])<1e-7
                    report['observations'].append(dict(id=spec['id'],bits=key,enemies=enemies,side=side,**x))
    b.close()
assert len(report['observations'])==80 and not report['errors'] and not report['requests']
Path(sys.argv[1]).write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'status':'ANALYTICAL_OBSERVATIONS_REPRODUCED','observations':80,'commit':report['commit'],'artifactSha256':report['artifactSha256'],'nativeAcceptance':False}))
