from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,hashlib,csv,collections,re
root=Path(__file__).resolve().parent;out=root/'qa';out.mkdir(exist_ok=True)
old=Path(sys.argv[1]);new=Path(sys.argv[2]);checks=[];errors=[];requests=[]
def ck(v,label):
    assert v,label;checks.append(label)
shim='<script>window.store={};Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}});</script>'
with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);pages=[]
    for f in [old,new]:
        p=b.new_page(viewport={'width':390,'height':844});p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None);p.set_content(f.read_text().replace('<head>','<head>'+shim,1));pages.append(p)
    a,p=pages
    ck(p.evaluate('RELEASE_VERSION==="1c"&&STRAT_VERSION===RELEASE_VERSION&&document.title.includes("v1c")&&document.body.innerText.includes("INTELLIGENCE / v1c")'),'release metadata single source')
    ck(p.evaluate('JSON.stringify(BASE_META)')==a.evaluate('JSON.stringify(BASE_META)'),'Ranked snapshot exact runtime equality')
    ck(p.evaluate('JSON.stringify(FOUNDATION)')==a.evaluate('JSON.stringify(FOUNDATION)'),'foundation exact runtime equality')
    ck(p.evaluate('JSON.stringify(KN115)')==a.evaluate('JSON.stringify(KN115)'),'legacy knowledge exact runtime equality')
    ck(p.evaluate('JSON.stringify(EVIDENCE113)')==a.evaluate('JSON.stringify(EVIDENCE113)'),'legacy evidence exact runtime equality')
    # Every champion x field checked; not independent source verification.
    audit=p.evaluate('''()=>{const I=INTELLIGENCE1C,counts={},levels={},records=[],violations=[];let checks=0;function ck(v,label){checks++;if(!v)violations.push(label)}for(const n of NAMES){const row=I.profiles[n];ck(row.champion===n,n+' identity');ck(JSON.stringify(Object.keys(row.fields))===JSON.stringify(I.fields),n+' fields');ck(row.signals.every(t=>has(t,n)),n+' positive-only signals');for(const f of I.fields){const x=row.fields[f];levels[x.level]=(levels[x.level]||0)+1;counts[f]??={};counts[f][x.level]=(counts[f][x.level]||0)+1;ck(x.patch==='7.3g'&&typeof x.limits==='string'&&!!x.limits,n+' scope '+f);ck(x.level==='E0'?x.value===null&&x.source.length===0:x.value!==null&&x.source.length>0,n+' evidence '+f);ck(x.claims.every(c=>c.champion===n&&c.field===f),n+' claim reference '+f);records.push({champion:n,field:f,level:x.level,value:x.value,source:x.source,limits:x.limits,claims:x.claims.map(y=>y.id)});}}return {checks,violations,counts,levels,records,claims:RESEARCH1C.claims.length};}''')
    ck(not audit['violations'],'all profile field contracts');ck(len(audit['records'])==143*16,'143x16 field matrix');ck(audit['levels'].get('E0',0)>0 and audit['levels'].get('E3',0)==0,'no inflated source certainty');ck(audit['claims']==len(json.loads((Path(__file__).resolve().parent/'research/claims.json').read_text())['claims']),'runtime claim ledger exact count');ck(p.evaluate("RESEARCH1C.claims.filter(x=>x.level==='E1').length===17 && RESEARCH1C.claims.filter(x=>x.level==='E3'&&x.activation).length===29 && RESEARCH1C.claims.filter(x=>x.level==='E3'&&x.decisionAdvice&&!x.activation).length>=115"),'inherited and reviewed evidence distinguished; historical prefix checked separately')
    # Exhaustive ordered distinct pairs, both relation sides; verify legacy rows not displaced and every rule predicate.
    js='''()=>{const out={},all=NAMES;for(const n of all){out[n]={enemy:[],ally:[]};for(const other of all){if(other===n)continue;for(const side of ['enemy','ally']){const a=side==='ally'?[n,other]:[n],e=side==='enemy'?[other]:[],rows=interactions115(n,a,e),exact=strategicEvidence113(n,a,e);out[n][side].push({other,rows,exact:exact.map(x=>({id:x.id,kind:x.kind,other:x.other}))});}}}return out;}'''
    baseline=a.evaluate(js);current=p.evaluate(js)
    counts=collections.Counter();rules=collections.Counter();failures=[];pairchecks=0;byChampion={}
    for n,by in current.items():
        byChampion[n]={}
        for side,items in by.items():
            added=0;before=0;after=0
            for x,y in zip(items,baseline[n][side]):
                pairchecks+=1
                if x['other']!=y['other'] or x['exact']!=y['exact'] or any(r not in x['rows'] for r in y['rows']):failures.append((n,side,x['other'],'baseline lost'))
                if len(x['rows'])>1 or (x['exact'] and x['rows']):failures.append((n,side,x['other'],'pair precedence'))
                before+=bool(y['rows'] or y['exact']);after+=bool(x['rows'] or x['exact']);
                for r in x['rows']:
                    if r['id'].startswith('1c-'):
                        if y['rows'] or y['exact'] or r['rankEffect']!='none' or r['evidenceLevel']!='E2' or r['inputLevel']!='E1':failures.append((n,side,x['other'],'fallback contract'))
                        added+=1;rules[r['id']]+=1
            byChampion[n][side]={'before':before,'after':after,'added':added};counts[side+'_before']+=before;counts[side+'_after']+=after;counts[side+'_added']+=added
    ck(not failures,'exhaustive pair precedence and legacy preservation');ck(pairchecks==143*142*2,'all ordered distinct pairs, both sides');ck(len(rules)==6,'all six new rule IDs observed')
    control=p.evaluate('''()=>{const I=INTELLIGENCE1C;let checks=0,failures=[],positive={};function ck(v,k){checks++;if(!v)failures.push(k)}for(const n of NAMES){for(const m of NAMES){if(n===m)continue;for(const side of ['enemy','ally']){const rows=I.infer(n,side==='ally'?[n,m]:[n],side==='enemy'?[m]:[],new Set());for(const x of rows){const r=I.rules.find(y=>y.id===x.id),target=x.provider===n?m:n,ps=I.profiles[x.provider].signals,ts=I.profiles[target].signals;ck(r.side===side&&r.provider.every(k=>ps.includes(k))&&(r.anyTarget?r.target.some(k=>ts.includes(k)):r.target.every(k=>ts.includes(k))),'predicate '+x.id);positive[x.id]=(positive[x.id]||0)+1;ck(I.infer(n,side==='ally'?[n,m]:[n],side==='enemy'?[m]:[],new Set([side+'|'+m])).length===0,'occupied '+x.id);}}}}ck(I.infer('Master Yi',['Master Yi'],[],new Set()).length===0,'no enemies');ck(I.infer('Unknown',[],['Jax'],new Set()).length===0,'unknown champion');ck(I.infer('Master Yi',['Master Yi','Master Yi'],['Unknown'],new Set()).length===0,'self/unknown');return {checks,failures,positive};}''')
    ck(not control['failures'],'positive and negative rule predicate checks')
    # All champion-role base/adaptive blank enemy cases, not randomized coverage.
    allrole=p.evaluate('''()=>{let checks=0,failures=[],count=0;const ck=(v,k)=>{checks++;if(!v)failures.push(k)};for(const n of NAMES)for(const r of roles(n))for(const mode of ['adaptive','base']){S=cp(DEFAULT);S.mode='quick';S.depth=0;S.side='B';S.role=r;S.buildMode=mode;S.picks={['B'+(r+1)]:{n,r}};reindex();const d=stratDecision108(),k=n+':'+r+':'+mode;count++;ck(!!d,k+' decision');if(!d)continue;ck(d.b.items.length===5&&d.b.items.every((x,i)=>KDB.items[x]&&compatible(x,d.b.items.filter((_,j)=>i!==j))),k+' items');ck(validateRunes(d.b.rune,d.b.minor),k+' runes');ck(d.b.spell.includes('Smite')===(r===1),k+' spell');ck(!d.q.commitRules.length&&!d.q.threats.length,k+' no enemy');ck(!d.c.complete&&!d.q.phase&&!d.q.strong,k+' uncertainty');ck(d.intelligence.knownIdentities.ally.includes(n)&&d.intelligence.knownIdentities.enemy.length===0,k+' context');}return {checks,failures,count};}''')
    ck(not allrole['failures'],'all legal champion-role modes');ck(allrole['count']==456,'228 champion-role x 2 modes')
    # Reuse official flex fixture for role-local abstention and known-role retention.
    fixture=json.loads((root.parent/'qa/v1a_fixture_reference.json').read_text())['fixture']
    p.evaluate('x=>{S=validateState({...cp(DEFAULT),...x});reindex()}',fixture)
    flex=p.evaluate('()=>{const d=stratDecision108();return {fixed:d.c.fixed,complete:d.c.complete,lanes:d.q.lanes,knownA:d.c.knownA,knownE:d.c.knownE,knownRoles:d.intelligence.knownRoles,trade:d.q.trade,phase:d.q.phase,strong:d.q.strong}}')
    ck(not flex['fixed'] and not flex['complete'] and flex['phase'] is None and flex['strong'] is None,'original flex abstention preserved')
    ck(all(flex['knownA'][r] and flex['knownE'][r] for row in flex['lanes'] for r in ([3,4] if row['l']==3 else [row['l']])),'only known roles produce lane signal')
    # Synthetic unrelated flex fixture: jungle and mid confirmed, baron/support ambiguous.
    st={'mode':'draft','side':'B','slot':2,'role':1,'depth':0,'picks':{'B1':{'n':'Shen','r':-1},'R1':{'n':'Malphite','r':-1},'R2':{'n':'Lee Sin','r':1},'B2':{'n':'Master Yi','r':1},'B3':{'n':'Ahri','r':2},'R3':{'n':'Orianna','r':2},'R4':{'n':'Jinx','r':3},'B4':{'n':'Ashe','r':3},'B5':{'n':'Gragas','r':-1},'R5':{'n':'Nautilus','r':-1}}}
    j='x=>{S=validateState({...cp(DEFAULT),...x});reindex();const d=stratDecision108();return {c:d.c,q:d.q,b:d.b,intelligence:d.intelligence,brief:stratBrief()}}'
    before=a.evaluate(j,st);after=p.evaluate(j,st)
    ck(not after['c']['fixed'] and not after['c']['complete'],'synthetic flex retained');ck(after['c']['knownE'][1]=='Lee Sin','enemy jungle role confirmed');ck('Role đối phương chưa xác nhận' not in after['q']['trade'] and 'Role đối phương chưa xác nhận' in before['q']['trade'],'known jungle guidance survives unrelated flex');ck(any(z['l']==2 for z in after['q']['lanes']),'known mid lane signals survive unrelated flex');ck(not after['q']['strong'] and not after['q']['phase'],'no strongside/phase without all required evidence');ck(after['b']['items']==before['b']['items'],'same build in flex fixture')
    for tab in ['draft','build','play']:
        p.evaluate('(t)=>{S.tab=t;render()}',tab);ck('Lỗi hiển thị' not in p.locator('#app').inner_text(),'UI '+tab);ck(p.evaluate('document.documentElement.scrollWidth<=innerWidth'),'mobile width '+tab);p.screenshot(path=str(out/(tab+'_390.png')),full_page=True)
    ck(p.locator('summary').filter(has_text='Evidence cơ chế').count()==1,'contextual inherited claim disclosure');ck(not errors,'no page errors');ck(not requests,'offline');b.close()
# output raw audit and counts, not a statement of matchup efficacy.
(root/'research'/'roster_matrix.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2)+'\n')
with (root/'research'/'roster_matrix.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.DictWriter(f,fieldnames=['champion','field','level','value','source','limits','claims']);w.writeheader();w.writerows({**r,**{k:json.dumps(r[k],ensure_ascii=False) for k in ('value','source','claims')}} for r in audit['records'])
with (root/'research'/'review_queue.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.DictWriter(f,fieldnames=['batch','champion','field','level','review_task','current_source']);w.writeheader()
    order=['mechanics','resource','crowdControl','mobility','damage','durability','teamfight','counter','synergy','powerCurve','economy','macro','build','failureModes','identity','evidence']
    for r in sorted(audit['records'],key=lambda r:(r['level']!='E0',order.index(r['field']),r['champion'])):
        w.writerow({'batch':order.index(r['field'])+1,'champion':r['champion'],'field':r['field'],'level':r['level'],'review_task':'Research missing field' if r['level']=='E0' else 'Review baseline and record scoped claims','current_source':' | '.join(r['source'])})
result={'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'checks':len(checks),'passed':checks,'matrixChecks':audit['checks'],'matrixLevels':audit['levels'],'fieldCounts':audit['counts'],'pairChecks':pairchecks,'pairCounts':dict(counts),'newRuleActivations':dict(rules),'predicateChecks':control,'allChampionRoleModes':allrole,'pairByChampion':byChampion,'flexOriginal':flex,'flexSynthetic':{'before':before,'after':after},'pageErrors':errors,'httpRequests':requests}
(out/'intelligence.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items() if k not in ['pairByChampion','flexOriginal','flexSynthetic','passed']},ensure_ascii=False,indent=2))
