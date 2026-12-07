"""Cumulative exact pair parity and pre-game context checks; no live or efficacy certification."""
import json,sys,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
old,new=map(Path,sys.argv[1:3])
checks=[];errors=[];requests=[]
def ck(ok,label):
    assert ok,label
    checks.append(label)
shim='<script>Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});</script>'
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    pages=[]
    for file in (old,new):
        page=browser.new_page(viewport={'width':390,'height':844})
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
        page.set_content(file.read_text().replace('<head>','<head>'+shim,1))
        pages.append(page)
    a,p=pages
    prior=a.evaluate('RESEARCH1C.mechanismPairs')
    current=p.evaluate('RESEARCH1C.mechanismPairs')
    ck(len(prior)==345 and current[:len(prior)]==prior,'all 345 earlier generated rows exact')
    ck(a.evaluate('RESEARCH1C.reviewedPairs')==p.evaluate('RESEARCH1C.reviewedPairs'),'all explicit rows exact')
    specs=p.evaluate('RESEARCH1C.contextRules')
    claims={x['id']:x for x in p.evaluate('RESEARCH1C.claims')}
    for row in specs['loadout']:
        for cid in row['claims']:
            n=claims[cid]['champion']
            own=n if row['side']=='own' else ('Garen' if n!='Garen' else 'Ashe')
            ctx={'n':own,'allyNames':[n] if row['side']=='ally' else [],'enemyNames':[n] if row['side']=='enemy' else []}
            b={'items':[row['asset']] if row['type']=='item' else [],'rune':row['asset'] if row['type']=='rune' else '', 'minor':[],'spell':row['asset'] if row['type']=='spell' else ''}
            data={'c':ctx,'b':b,'id':row['id']+'|'+cid}
            found=p.evaluate("x=>contextWindows1c(x.c,x.b).filter(z=>z.id===x.id)",data)
            ck(len(found)==1 and found[0]['claimIds']==[cid] and found[0]['progress']=='unknown' and found[0]['rankEffect']=='none' and len(found[0]['sourceUrls'])>=2,data['id']+' exact context and sources')
            ck(not p.evaluate("x=>contextWindows1c(x.c,{items:[],rune:'',minor:[],spell:''}).some(z=>z.id===x.id)",data),data['id']+' absent asset abstains')
            if row['side']!='own':
                ck(not p.evaluate("x=>contextWindows1c({...x.c,allyNames:[...x.c.allyNames,...x.c.enemyNames],enemyNames:[...x.c.allyNames,...x.c.enemyNames]},x.b).some(z=>z.id===x.id)",data),data['id']+' ambiguous identity abstains')
    for row in specs['multi']:
        for own in row['own']:
            n=claims[own]['champion']
            ally=next((claims[k]['champion'] for k in row['ally'] if claims[k]['champion']!=n),None)
            enemy=next((claims[k]['champion'] for k in row['enemy'] if claims[k]['champion'] not in (n,ally)),None)
            if ally is None or enemy is None:continue
            data={'c':{'n':n,'allyNames':[ally],'enemyNames':[enemy]},'id':row['id']}
            found=p.evaluate("x=>contextWindows1c(x.c,{}).filter(z=>z.id===x.id)",data)
            ck(len(found)==1 and set(found[0]['names'])=={n,ally,enemy} and found[0]['rankEffect']=='none' and found[0]['progress']=='unknown',row['id']+' '+n+' all participants')
            ck(not p.evaluate("x=>contextWindows1c({...x.c,enemyNames:[]},{}).some(z=>z.id===x.id)||contextWindows1c({...x.c,allyNames:[]},{}).some(z=>z.id===x.id)",data),row['id']+' '+n+' missing participant abstains')
    for side in ('B','R'):
        other='R' if side=='B' else 'B'
        state={'mode':'quick','depth':0,'side':side,'role':3,'picks':{side+'4':{'n':"Kog'Maw",'r':3},side+'5':{'n':'Braum','r':4},other+'1':{'n':'Jax','r':0}}}
        result=p.evaluate("""x=>{S=validateState({...cp(DEFAULT),...x});reindex();const d=stratDecision108();return {rows:contextWindows1c(d.c,d.b),brief:stratBrief(),b:d.b}}""",state)
        ck(any(x['id']=='1c-context-team-protect-denial' for x in result['rows']),side+' actual team check')
        ck(all(x['text'] in result['brief'] and all(u in result['brief'] for u in x['sourceUrls']) for x in result['rows']),side+' export preserves all rows and sources')
        for tab in ('draft','build','play'):
            p.evaluate("t=>{S.tab=t;render()}",tab)
            el=p.locator('[data-context-windows1c]')
            ck(el.count()==1 and all(x['text'] in el.text_content() for x in result['rows']),side+' '+tab+' all context advice')
        ck(p.evaluate("""()=>{const d=stratDecision108();const rows=contextWindows1c(d.c,d.b);if(!rows.length)return false;rows[0].names.push('fake');rows[0].sourceUrls.push('fake');return !contextWindows1c(d.c,d.b)[0].names.includes('fake')}"""),side+' fresh arrays')
    ck(not errors and not requests,'offline no page errors')
    browser.close()
report={'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'priorSha256':hashlib.sha256(old.read_bytes()).hexdigest(),'checks':len(checks),'passed':checks,'loadoutTemplates':len(specs['loadout']),'teamTemplates':len(specs['multi']),'scope':'Software advice conditions only; no combat or empirical certification','pageErrors':errors,'httpRequests':requests}
Path('/tmp/superbatch.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='passed'},ensure_ascii=False))
