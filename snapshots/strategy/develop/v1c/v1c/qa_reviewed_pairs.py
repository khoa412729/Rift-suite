"""Scoped paired mechanisms: two source claims, conditional inference, no scoring change."""
from pathlib import Path
import hashlib,json,sys
from playwright.sync_api import sync_playwright
from validate_research import load
from qa_semantic_suppression import audit_suppressions
old,new=map(Path,sys.argv[1:3]);root=Path(__file__).resolve().parent
prior=json.loads(Path(sys.argv[3]).read_text())['reviewedPairs']
rules=json.loads((root/'research/interaction_rules.json').read_text())['reviewedPairs']
claims={x['id']:x for x in json.loads((root/'research/claims.json').read_text())['claims']}
checks=[];errors=[];requests=[]
def ck(v,label):
    assert v,label
    checks.append(label)
shim='<script>Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});</script>'
for label in audit_suppressions(root):ck(True,label)
# Independently specified membership and scope, not generated from the runtime.
expected={}
for name in ('kog','vayne'):
    for defender in ('jax','shen','nilah','teemo'):expected[f'1c-pair-{name}-{defender}']=('enemy','attack_denial')
    expected[f'1c-pair-{name}-rammus']=('enemy','retaliation')
for name in ('kennen','ryze','xayah','seraphine'):expected[f'1c-pair-milio-{name}']=('enemy','cleanse_window')
expected['1c-pair-milio-braum']=('enemy','airborne_exception')
for name in ('ryze','nautilus','xayah'):expected[f'1c-pair-seraphine-{name}']=('ally','cc_followup')
for name in ('brand','lillia','kog','varus'):expected[f'1c-pair-amumu-{name}']=('ally','magic_followup')
# Batch B independently enumerated group memberships; no derivation from actual rule output.
for name in ('lucian','riven','twitch','lee-sin','ambessa'):
    for defender in ('jax','shen','nilah','teemo'):expected[f'1c-pair-{name}-{defender}']=('enemy','attack_denial')
    expected[f'1c-pair-{name}-rammus']=('enemy','retaliation')
for name in ('ahri','diana','irelia','tristana','gragas','lucian','zeri','rakan'):
    for defender in ('poppy','taliyah','vex','singed'):
        if (name,defender)!=('rakan','poppy'):expected[f'1c-pair-{name}-{defender}']=('enemy','dash_gate')
for name in ('kennen','ryze','xayah','seraphine','annie','fiddlesticks','hecarim'):
    for defender in ('olaf','morgana'):expected[f'1c-pair-{name}-{defender}']=('enemy','cc_immunity')
for name in ('nautilus','annie','fiddlesticks','hecarim'):expected[f'1c-pair-milio-{name}']=('enemy','cleanse_window')
for name in ('singed','soraka','nami'):expected[f'1c-pair-seraphine-{name}']=('ally','cc_followup')
for name in ('annie','nautilus','kennen','ryze','seraphine','lissandra','soraka','braum'):expected[f'1c-pair-caitlyn-{name}']=('ally','trap_followup')
for name in ('rakan','hecarim','gragas','jarvan-iv','diana','irelia','camille','rell'):expected[f'1c-pair-orianna-{name}']=('ally','ball_followup')
for name in ('kog','vayne','lucian','jhin','riven','twitch','lee-sin'):expected[f'1c-pair-nami-{name}']=('ally','attack_support')
ck(len(prior)==22 and rules[:22]==prior and len(rules)==122,'all 22 prior rows unchanged; 100 new pairs')
ck({x['id']:(x['side'],x['relation']) for x in rules}==expected and len(expected)==122,'122 independently enumerated relationships')
manifest=json.loads((root/'qa/reviewed_pairs_batch_b.json').read_text())
ck(manifest['priorPairs']==22 and manifest['newPairs']==100 and manifest['expected']==[{'id':x['id'],'side':x['side'],'relation':x['relation'],'a':claims[x['a']]['champion'],'b':claims[x['b']]['champion']} for x in rules],'frozen identity manifest')
# Engine outputs are compiled from admitted capabilities and compatibility templates.
generated=load()['mechanismPairs']
engine=json.loads((root/'research/interaction_rules.json').read_text())['mechanismEngine']
frozen=json.loads((root/'qa/mechanism_engine_manifest.json').read_text())
ck(frozen['schema']==2 and frozen['explicit']==122 and frozen['priorGenerated']==289 and frozen['generated']==len(generated)==465,'cumulative compiled rules with queue admissions')
prior_engine=json.loads(Path(sys.argv[4]).read_text())
ck(prior_engine['generated']==289 and [x for x in frozen['expected'] if x['id'] in {y['id'] for y in prior_engine['expected']}]==prior_engine['expected'],'all prior generated membership and order retained')
ck(frozen['templates']==len(engine['templates'])==47 and frozen['capabilities']==len(engine['capabilities'])==57,'capability/template inventory')
ck(frozen['expected']==[{'id':x['id'],'a':claims[x['a']]['champion'],'b':claims[x['b']]['champion'],'side':x['side'],'relation':x['relation'],'template':x['template']} for x in generated],'frozen compiled membership')
ck(len({(x['side'],*sorted((claims[x['a']]['champion'],claims[x['b']]['champion'])),x['relation']) for x in rules+generated})==587,'no duplicated champion pair/side/relation')
ck(len({(x['side'],*sorted((claims[x['a']]['champion'],claims[x['b']]['champion']))) for x in rules+generated})==frozen['uniquePairSides']==556,'distinct pair/side coverage')
from collections import defaultdict
pair_ids=defaultdict(set)
for x in rules+generated:
    n,m=claims[x['a']]['champion'],claims[x['b']]['champion']
    pair_ids[(n,m,x['side'])].add(x['id']);pair_ids[(m,n,x['side'])].add(x['id'])
ck(sum(len(ids)>1 for ids in pair_ids.values())==2*frozen['multiPairSides']==62,'multi-relation pair sides')
ck(len(frozen['suppressed'])==131 and frozen['excludedRole']==6 and frozen['excludedSelf']==1,'disposition ledger size')
by_id={x['id']:x for x in rules+generated}
typed={(side,*sorted((n,m)),rel) for side,n,m,rel in engine['exclude']}
for row in frozen['suppressed']:
    key=(row['side'],*sorted((row['a'],row['b'])),row['relation'])
    if row['winner']=='typed':ck(key in typed,row['id']+' typed exclusion is scoped')
    else:
        winner=by_id[row['winner']]
        ck(key==(winner['side'],*sorted((claims[winner['a']]['champion'],claims[winner['b']]['champion'])),winner['relation']),row['id']+' suppression only on same semantic relation')
ck(sum(len(engine['capabilities'][t['a']])*len(engine['capabilities'][t['b']]) for t in engine['templates'])==len(generated)+len(frozen['suppressed'])+frozen['excludedRole']+frozen['excludedSelf'],'complete template expansion disposition')
ck(load()['reviewedPairs']==rules,'explicit rule values preserved')
# Independently admit the reviewed subset of the 100 intake questions; no silent expansion.
queue=json.loads((root/'research/interaction_expansion_queue.json').read_text())
intake=[x for x in queue['rows'] if x['runtime']]
ck(len(queue['rows'])==100 and len(intake)==81,'queue admission count')
ck({x['ruleId'] for x in intake}=={x['id'] for x in generated if x['template'] in ('mundo-first-control','lethal-invulnerability','true-shield-window','return-choice-zone','channel-suppression','channel-separation','execute-shield-check','resource-hit-check')},'exact admitted intake membership')
for x in intake:
    row=by_id[x['ruleId']]
    ck(x['status']=='ADMITTED_E2_CONDITIONAL' and [row['a'],row['b']]==[x['a']['claim'],x['b']['claim']] and row['side']==x['side'],x['ruleId']+' intake scope')
ck(all(x['status']=='REVIEW_REQUIRED' and not x['runtime'] for x in queue['rows'] if x not in intake),'unresolved intake not shipped')
rules=rules+generated
with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);pages=[]
    for f in (old,new):
        p=b.new_page(viewport={'width':390,'height':844})
        p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
        p.set_content(f.read_text().replace('<head>','<head>'+shim,1));pages.append(p)
    a,p=pages
    prev_page=b.new_page()
    prev_page.set_content(Path(sys.argv[5]).read_text().replace('<head>','<head>'+shim,1))
    prev_rows=prev_page.evaluate('RESEARCH1C.mechanismPairs')
    supplements={
    "1c-mech-sunlight-attack-leona-kog-maw": [
        " Bio-Arcane Barrage thêm sát thương phép trên đòn đánh; không suy ra phần sát thương bổ sung tiêu Sunlight riêng.",
        " Sát thương phép bổ sung gắn với đòn đánh trúng; không mặc định mỗi thành phần sát thương tiêu một dấu."
    ],
    "1c-mech-sunlight-attack-leona-varus": [
        " Phân biệt đòn đánh tích Blight và kỹ năng kích nổ Blight gây sát thương phép; không mặc định mỗi cộng dồn tiêu Sunlight riêng.",
        " Tích Blight bằng đòn đánh, kích nổ bằng kỹ năng khác khi hợp lệ; kiểm tra Sunlight còn hay không, không suy ra số lần tiêu dấu."
    ],
    "1c-mech-outside-attacks-kog-maw-xin-zhao": [
        " Sát thương phép bổ sung gắn với đòn đánh; kiểm tra vị trí nguồn, không suy ra phần phép tự vượt vùng.",
        " Xét nguồn của đòn đánh và phần sát thương phép bổ sung; không mặc định mọi thành phần đều bị chặn."
    ],
    "1c-mech-outside-attacks-varus-xin-zhao": [
        " Đòn đánh tích Blight khác kỹ năng kích nổ Blight gây sát thương phép; kiểm tra vị trí nguồn khi gây sát thương, không suy ra kích nổ vượt vùng.",
        " Phân biệt nhịp tích Blight và kích nổ bằng kỹ năng khác; kiểm tra vị trí nguồn, không mặc định vùng chặn mọi thành phần."
    ]
}
    adjusted=[]
    for row in prev_rows:
        row=dict(row)
        if row['id'] in supplements:
            row['adviceA']+=supplements[row['id']][0]
            row['adviceB']+=supplements[row['id']][1]
        adjusted.append(row)
    ck(len(prev_rows)==289 and [x for x in generated if x['id'] in {y['id'] for y in prev_rows}]==adjusted,'prior generated rows exact except four independently specified delivery supplements')
    ck(sum(x['id'] in supplements for x in prev_rows)==4,'four scoped supplements on historical winners')
    prev_page.close()
    ck(p.evaluate('()=>Object.fromEntries(NAMES.map(n=>[n,roles(n)]))')==engine['roles'],'engine roles match actual frozen catalog')
    ck(p.evaluate('RESEARCH1C.mechanismPairs')==generated,'reproducible compiled payload')
    # Exhaustive ordered roster-pair membership and no unintended activations.
    actual=p.evaluate("""()=>{const out=[];let count=0;for(const n of NAMES)for(const other of NAMES){if(n===other)continue;for(const side of ['ally','enemy']){count++;for(const r of INTELLIGENCE1C.reviewedPairWindows(n,side==='ally'?[other]:[],side==='enemy'?[other]:[]))out.push([n,other,side,r.id]);}}return {count,out}}""")
    want=[]
    for x in rules:
        n,m=claims[x['a']]['champion'],claims[x['b']]['champion']
        want.extend([[n,m,x['side'],x['id']],[m,n,x['side'],x['id']]])
    ck(actual['count']==143*142*2 and len(want)==1174 and sorted(actual['out'])==sorted(want),'40612 ordered contexts; 1174 scoped activations only')
    script="""x=>{S=validateState({...cp(DEFAULT),...x});reindex();const d=stratDecision108(),q={...d.q};delete q.synthesis;q.commitRules=q.commitRules.filter(z=>z.family!=='reviewed_pair');return {b:d.b,order:d.order,q,alerts:d.alerts,rows:d.q.commitRules.filter(z=>z.family==='reviewed_pair'),s:d.q.synthesis,brief:stratBrief(),build:own115(d).build}}"""
    # Named explicit role selection, independently checked against the frozen catalog.
    for x in rules:
        ca,cb=claims[x['a']],claims[x['b']];n,m=ca['champion'],cb['champion']
        for own,other,key in ((n,m,'adviceA'),(m,n,'adviceB')):
            v={'n':own,'m':other,'side':x['side']}
            rows=p.evaluate("""x=>INTELLIGENCE1C.reviewedPairWindows(x.n,x.side==='ally'?[x.m,x.m]:[],x.side==='enemy'?[x.m,x.m]:[])""",v)
            ck({z['id'] for z in rows}==pair_ids[(own,other,x['side'])] and len(rows)==len(pair_ids[(own,other,x['side'])]),x['id']+' '+own+' exact contextual membership')
            row=next(z for z in rows if z['id']==x['id']);ck(row['text']==x[key],x['id']+' '+own+' exact reciprocal advice')
            ck(row['relation']==x['relation'] and row['rankEffect']=='none' and row['progress']=='unknown' and row['inputLevel']=='E3' and row['evidenceLevel']=='E2',x['id']+' conditional scope')
            if 'template' in x:ck(row['template']==x['template'] and row['group']==x['groupA' if key=='adviceA' else 'groupB'],x['id']+' direction-specific synthesis group')
            ck(row['claimIds']==[x['a'],x['b']] and row['sourceUrls']==[ca['source']['url'],cb['source']['url']],x['id']+' dual provenance')
            wrong=p.evaluate("""x=>INTELLIGENCE1C.reviewedPairWindows(x.n,x.side==='enemy'?[x.m]:[],x.side==='ally'?[x.m]:[])""",v)
            other_side='ally' if x['side']=='enemy' else 'enemy'
            ck({z['id'] for z in wrong}==pair_ids.get((own,other,other_side),set()) and all(z['id']!=x['id'] for z in wrong),x['id']+' wrong-side rule abstains, valid opposite-side rules retained')
            ck(not p.evaluate("x=>INTELLIGENCE1C.reviewedPairWindows(x.n,[x.m],[x.m]).length",v),x['id']+' conflicting identity abstention')
        roles=p.evaluate("x=>[roles(x[0]),roles(x[1])]",[n,m])
        valid=[(r,s) for r in roles[0] for s in roles[1] if x['side']=='enemy' or r!=s]
        ck(bool(valid),x['id']+' catalog-supported slots')
        r,s=valid[0]
        for side in ('B','R'):
            other=side if x['side']=='ally' else ('R' if side=='B' else 'B')
            state={'mode':'quick','depth':0,'side':side,'role':r,'picks':{side+str(r+1):{'n':n,'r':r},other+str(s+1):{'n':m,'r':s}}}
            pre,post=[page.evaluate(script,state) for page in pages]
            ck(all(pre[k]==post[k] for k in ('b','order','q','alerts')),x['id']+' '+side+' only paired advice differs')
            ck({z['id'] for z in post['rows']}==pair_ids[(n,m,x['side'])] and len(post['rows'])==len(pair_ids[(n,m,x['side'])]),x['id']+' '+side+' exact selected activation')
            selected=next(z for z in post['rows'] if z['id']==x['id'])
            found=[z for g in post['s']['primary']+post['s']['additional'] for z in g['checks'] if z['id']==x['id']]
            ck(len(found)==1 and found[0]['text']==x['adviceA'] and found[0]['sourceUrls']==selected['sourceUrls'],x['id']+' '+side+' synthesis retention')
            ck(x['adviceA'] in post['brief'] and all(u in post['brief'] for u in selected['sourceUrls']) and 'không tự đổi core' in post['build'],x['id']+' '+side+' briefing and build scope')
        # Real selected views for each relationship, and candidate rank/explanation before selecting.
        for tab in ('draft','build','play'):
            p.evaluate('(t)=>{S.tab=t;render()}',tab)
            el=p.locator('[data-synthesis1c]')
            ck(el.count()==1 and x['adviceA'] in el.text_content(),x['id']+' '+tab+' real advice')
        candidate="""x=>{S=validateState({...cp(DEFAULT),...x.state});delete S.picks[S.side+(S.role+1)];reindex();const rows=draftCandidates106(S.picks,S.side+(S.role+1));const z=rows.find(z=>z.n===x.n);return {scores:rows.map(z=>[z.n,z.rawScore,z.score,z.parts]),html:z?pickExplanation106(z):''}}"""
        pre,post=[page.evaluate(candidate,{'state':state,'n':n}) for page in pages]
        ck(pre['scores']==post['scores'],x['id']+' exact candidate score parity')
        ck(bool(post['html']) and all(u in post['html'] for u in [ca['source']['url'],cb['source']['url']]),x['id']+' candidate source provenance')
        ck(post['html'].count(p.evaluate('s=>H(s)',x['adviceA']))==1,x['id']+' candidate paired advice shown once')
    ck(not p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Unknown',[],['Jax']).length"),'unknown subject')
    ck(not p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Vayne',[],[]).length"),'no invented opponent')
    # Multiple mechanisms retained without a display cap.
    multi=p.evaluate("""()=>INTELLIGENCE1C.reviewedPairWindows('Vayne',[],['Jax','Shen','Nilah','Teemo','Rammus'])""")
    ck(len(multi)==5 and len({z['id'] for z in multi})==5,'all five named blockers retained')
    ck(multi==p.evaluate("""()=>INTELLIGENCE1C.reviewedPairWindows('Vayne',[],['Rammus','Teemo','Nilah','Shen','Jax','Jax'])"""),'deterministic and deduplicated')
    # Mixed full legal teams: preserve all conditions, candidate rank and selected advice.
    for side in ('B','R'):
        other='R' if side=='B' else 'B'
        picks={side+'3':{'n':'Lucian','r':2},side+'5':{'n':'Nami','r':4},other+'1':{'n':'Jax','r':0},other+'2':{'n':'Rammus','r':1},other+'3':{'n':'Vex','r':2},other+'4':{'n':'Nilah','r':3},other+'5':{'n':'Shen','r':4}}
        state={'mode':'quick','depth':0,'side':side,'role':2,'picks':picks}
        pre,post=[page.evaluate(script,state) for page in pages]
        ck(all(pre[k]==post[k] for k in ('b','order','q','alerts')),side+' mixed context decision parity')
        ids={z['id'] for z in post['rows']}
        ck(ids=={'1c-pair-lucian-jax','1c-pair-lucian-rammus','1c-pair-lucian-vex','1c-pair-lucian-nilah','1c-pair-lucian-shen','1c-pair-nami-lucian','1c-mech-resource-hit-check-lucian-jax','1c-mech-resource-hit-check-lucian-nilah','1c-mech-resource-hit-check-lucian-shen'},side+' mixed context all nine paired rules')
        shown=[z['id'] for g in post['s']['primary']+post['s']['additional'] for z in g['checks'] if z['id'].startswith(('1c-pair-','1c-mech-'))]
        ck(set(shown)==ids and len(shown)==9,side+' no lost or duplicate conditions')
        p.evaluate("()=>{S.tab='draft';render()}")
        p.locator('[data-cp-clear="pick:'+other+'3"]').click()
        ck(not p.evaluate("stratDecision108().q.commitRules.some(z=>z.id==='1c-pair-lucian-vex')"),side+' real pick removal clears only removed rule')
        ck(p.evaluate("stratDecision108().q.commitRules.filter(z=>z.family==='reviewed_pair').length")==8,side+' other eight conditions retained')
    # Named qualitative boundaries, not just manifest equality.
    ck(not p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Ezreal',[],['Taliyah']).some(z=>z.relation==='dash_gate')"),'blink is not dash')
    ck(p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Ezreal',[],['Taliyah']).some(z=>z.relation==='blink_exception')"),'explicit blink exception')
    ck(not p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Milio',[],['Kalista']).some(z=>z.relation==='cleanse_window')"),'airborne is not cleanseable root')
    ck(p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Pyke',[],['Tryndamere']).some(z=>z.group==='finish'&&z.relation==='lethal_gate')"),'execute is conditional on death eligibility')
    ck(p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Lux',[],['Mel']).some(z=>z.relation==='beam_exception'&&z.text.includes('invulnerability'))"),'beam and invulnerability distinct')
    ck(not p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Lux',[],['Mel']).some(z=>z.relation==='projectile_denial')"),'no false beam reflection')
    ck(not p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Master Yi',[],['Jax']).some(z=>z.template)"),'existing typed pair not duplicated')
    ck(p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Miss Fortune',[],['Janna']).some(z=>z.relation==='channel_displacement')"),'channel displacement condition')
    ck(p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Yone',[],['Caitlyn']).some(z=>z.relation==='return_position')"),'return location not assumed dash')
    ck(p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Corki',['Lux'],[]).some(z=>z.relation==='resist_followup')"),'magic shred only eligible damage')
    ck(not p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Corki',['Vayne'],[]).some(z=>z.relation==='resist_followup')"),'no unsupported true damage amplification')
    ck(p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Katarina',[],['Zilean']).some(z=>z.relation==='revive_reset'&&z.text.includes('Không suy ra'))"),'revival does not assert reset semantics')
    ck(p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Miss Fortune',['Kennen'],[]).map(z=>z.relation)")==['channel_setup'],'Kennen ally setup')
    ck(p.evaluate("INTELLIGENCE1C.reviewedPairWindows('Miss Fortune',[],['Kennen']).map(z=>z.relation)")==['channel_risk'],'Kennen enemy interrupt risk')
    for side in ('B','R'):
        opp='R' if side=='B' else 'B'
        picks={side+'1':{'n':'Darius','r':0},opp+'1':{'n':'Tryndamere','r':0},opp+'2':{'n':'Kindred','r':1},opp+'5':{'n':'Zilean','r':4}}
        state={'mode':'quick','depth':0,'side':side,'role':0,'picks':picks}
        pre,post=[page.evaluate(script,state) for page in pages]
        ck(all(pre[k]==post[k] for k in ('b','order','q','alerts')),side+' multi-relation protected decisions')
        expected=set().union(*(pair_ids[('Darius',n,'enemy')] for n in ('Tryndamere','Kindred','Zilean')))
        ck(len(expected)==6 and {z['id'] for z in post['rows']}==expected,side+' six distinct mechanisms retained')
        ck({z['id'] for g in post['s']['primary']+post['s']['additional'] for z in g['checks'] if z['id'].startswith('1c-mech-')}==expected,side+' all six in synthesis')
        ck(all(z['text'] in post['brief'] and all(u in post['brief'] for u in z['sourceUrls']) for z in post['rows']),side+' all six in export')
        for tab in ('draft','build','play'):
            p.evaluate('(t)=>{S.tab=t;render()}',tab)
            el=p.locator('[data-synthesis1c]')
            ck(el.count()==1 and all(z['text'] in el.text_content() for z in post['rows']),side+' '+tab+' all six readable')
        ck(p.evaluate("""()=>{let a=INTELLIGENCE1C.reviewedPairWindows('Darius',[],['Kindred']);const original=JSON.stringify(a);a[0].text='bad';a[0].sourceUrls.push('bad');a[0].names.push('bad');a[0].claimIds.push('bad');a[0].abilityLabels.push('bad');return JSON.stringify(INTELLIGENCE1C.reviewedPairWindows('Darius',[],['Kindred']))===original}"""),side+' fresh result arrays')
        p.evaluate("()=>{S.tab='draft';render()}")
        p.locator('[data-cp-clear="pick:'+opp+'2"]').click()
        ck(set(p.evaluate("stratDecision108().q.commitRules.filter(z=>z.family==='reviewed_pair').map(z=>z.id)"))==expected-pair_ids[('Darius','Kindred','enemy')],side+' removal retains other four')
    ck(not errors,'no JavaScript errors');ck(not requests,'offline');b.close()
report={'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'baselineSha256':hashlib.sha256(old.read_bytes()).hexdigest(),'pairs':len(rules),'uniquePairSides':frozen['uniquePairSides'],'multiPairSides':frozen['multiPairSides'],'sameRelationSuppressions':len(frozen['suppressed']),'legacySubjectScanInspections':2*142*2*len(rules),'sparseExactBucketInspections':len(actual['out']),'explicitPairs':122,'generatedPairs':len(generated),'capabilities':len(engine['capabilities']),'templates':len(engine['templates']),'orderedContexts':actual['count'],'orderedActivations':len(actual['out']),'checks':len(checks),'passed':checks,'scope':'Conditional pair inference from two existing reviewed descriptions; not live combat testing or empirical score calibration.','pageErrors':errors,'httpRequests':requests}
Path('/tmp/reviewed-pairs.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='passed'},ensure_ascii=False))
