"""Optional external-evidence preparation; never closes a release gate or fabricates measurements."""
import argparse, hashlib, json
from pathlib import Path
from playwright.sync_api import sync_playwright, Error
from qa_delivery import delivery_audit

P=Path(__file__).resolve().parents[1]; H=P/'Rift_Laboratory_v1_1_preview.html'
CASES=[
 {'id':'YI-AA-L1','champion':'Master Yi','level':1,'items':[],'mode':'auto','text':'','seconds':4},
 {'id':'YI-AA-L15','champion':'Master Yi','level':15,'items':['Long Sword'],'mode':'auto','text':'','seconds':4},
 {'id':'LUX-Q-L15','champion':'Lux','level':15,'items':[],'mode':'script','text':'0 Q 1','seconds':3},
]

def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--out',type=Path,required=True);args=ap.parse_args()
 html=H.read_text(); result={'schema':1,'patch':'7.3g','runtime_sha256':hashlib.sha256(H.read_bytes()).hexdigest(),'scope':'automated desktop/headless only; not physical-device or client verification','browsers':{},'calibration':[]}
 with sync_playwright() as w:
  for name in ('chromium','firefox','webkit'):
   engine=getattr(w,name);system=Path('/usr/bin/chromium') if name=='chromium' else None
   exe=system if system and system.is_file() else Path(engine.executable_path)
   if not exe.is_file():result['browsers'][name]={'status':'NOT_AVAILABLE','reason':'browser executable not installed'};continue
   browser=None
   try:
    browser=engine.launch(executable_path=str(exe),args=['--no-sandbox'] if name=='chromium' else [])
    ctx=browser.new_context(offline=True,viewport={'width':390,'height':844});p=ctx.new_page();errors=[];requests=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
    origin='PASS'
    try:p.goto(H.resolve().as_uri(),wait_until='load')
    except Error as e:
     if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(e):raise
     origin='BLOCKED_BY_POLICY';p.close();p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None);p.set_content(html)
    assert p.locator('h1').inner_text()=='Build Lab'
    for route in ('combat','knowledge','diagnostics','builds'):
     p.evaluate('v=>rwGo(v)',route);assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),route
    cases=p.evaluate(r'''cases=>cases.map(c=>{const config=ResearchAPI.sessionState({...defaultLabR3(c.champion),level:c.level,itemsA:c.items,runesA:[],mode:c.mode,text:c.text,seconds:c.seconds,allowBaseline:true,hp:100000,armor:0,mr:0,compare:false,defEnabled:false,adapter:false,allowTemplate:true,itemOverlay:false,advancedOverlay:false,uptime:100});const run=ResearchAPI.simulate(config);if(run.result.status!=='partial')throw Error(c.id+': unavailable');return {id:c.id,config,model_only:{metrics:ResearchAPI.metrics(run),rows:run.result.rows},client_observation:null};})''',CASES)
    assert not errors and not requests,(errors,requests)
    if not result['calibration']:result['calibration']=cases
    else:assert result['calibration']==cases,'cross-browser deterministic model mismatch'
    delivery_checks=[]
    def check(ok,label):
     assert ok,label
     delivery_checks.append(label)
    delivery=delivery_audit(browser,H,check)
    result['browsers'][name]={'delivery':delivery,'delivery_checks':len(delivery_checks),'status':'PASS','version':browser.version,'file_origin':origin,'routes':4,'calibration_cases':len(cases)}
   except Exception as e:result['browsers'][name]={'status':'FAIL','reason':str(e)}
   finally:
    if browser:browser.close()
 args.out.parent.mkdir(parents=True,exist_ok=True);args.out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result['browsers'],indent=2))
 return int(not result['calibration'] or any(x['status']=='FAIL' for x in result['browsers'].values()))

if __name__=='__main__':raise SystemExit(main())
