"""Compare actual pre-refactor and candidate engines. No outcome/skill claim."""
from pathlib import Path
import sys,json,hashlib
from playwright.sync_api import sync_playwright
old,new=map(Path,sys.argv[1:3]);root=Path(__file__).resolve().parent.parent
fixture=json.loads((root/'qa/v1a_fixture_reference.json').read_text())['fixture']
errors=[];requests=[];checks=[]
def ck(v,label):
    assert v,label
    checks.append(label)
shim='<script>Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}});</script>'
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);pages=[]
    for f in (old,new):
        p=browser.new_page(viewport={'width':390,'height':844})
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
        p.set_content(f.read_text().replace('<head>','<head>'+shim,1));pages.append(p)
    script="""x=>{S=validateState({...cp(DEFAULT),...x});reindex();const k=S.mode==='quick'?S.side+(S.role+1):turn(S.picks);const rows=k&&!S.picks[k]?cand5(S.picks,k):[];const branch=k&&!S.picks[k]?cand5(S.picks,k,false,true):[];const ranking=S.mode==='draft'?recommend(S.picks):[];const d=stratDecision108();return {rows,branch,ranking,bans:banRank(),brief:stratBrief(),copy:quickBrief7(),summary:S.mode==='quick'?quickSummary():null,explanations:rows.slice(0,5).map(pickExplanation106),decision:d};}"""
    cases=[]
    for side in ('B','R'):
        for depth in (0,1,2):
            cases.append({'mode':'draft','side':side,'slot':1,'role':1,'depth':depth,'intent':'Master Yi'})
            cases.append({'mode':'draft','side':side,'slot':3,'role':1,'depth':depth,'picks':{'B1':{'n':'Malphite','r':-1},'R1':{'n':'Ahri','r':-1},'R2':{'n':'Nautilus','r':-1}}})
        for role in range(5):
            for weight in (0,30,100):
                cases.append({'mode':'quick','side':side,'role':role,'weight':weight,'depth':0})
        cases.append({'mode':'quick','side':side,'role':4,'depth':0,'picks':{side+'5':{'n':'Nautilus','r':4},('R' if side=='B' else 'B')+'2':{'n':'Olaf','r':1}}})
    cases.append({'mode':'quick','side':'B','role':1,'depth':0,'intent':'Master Yi','pool':{'Master Yi':3,'Vi':2,'Jarvan IV':1},'onlyPool':True,'bans':[{'n':'Vi','s':'R'}]})
    cases.append({'mode':'draft','side':'R','slot':1,'role':1,'depth':3,'intent':'Master Yi','bans':[{'n':'Rammus','s':'B'}]})
    cases.extend([fixture,{**fixture,'buildMode':'base'},{**fixture,'plans':{'Master Yi:1':'bruiser'}}])
    for i,case in enumerate(cases):
        a,b=[p.evaluate(script,case) for p in pages]
        ck(a==b,'exact public decision parity case '+str(i))
        ck(b['brief']==b['copy'],'brief export alias case '+str(i))
    ck(not errors,'no JS errors');ck(not requests,'offline');browser.close()
print(json.dumps({'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'baselineSha256':hashlib.sha256(old.read_bytes()).hexdigest(),'cases':len(cases),'checks':len(checks),'passed':checks,'pageErrors':errors,'httpRequests':requests},ensure_ascii=False,indent=2))
