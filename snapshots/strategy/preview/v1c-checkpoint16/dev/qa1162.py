from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json,hashlib
src=Path(sys.argv[1]);checks=[];errors=[];requests=[]
def check(x,label):
 assert x,label;checks.append(label)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None);p.set_content(src.read_text().replace('<head>','<head><script>window.testStore={};Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(k){return testStore[k]??null},setItem(k,v){testStore[k]=String(v)},removeItem(k){delete testStore[k]}}});</script>',1));p.set_default_timeout(5000)
 def edit(k,n):
  p.locator(f'[data-cp-open="edit:{k}"]').click();p.locator('.cp8-input').fill(n);p.locator(f'[data-cp-value="{n}"]').click()
 for side in ['B','R']:
  p.evaluate('''side=>{S=cp(DEFAULT);Object.assign(S,{side,role:1,slot:2,depth:0,picks:{B1:{n:'Garen',r:0},R1:{n:'Darius',r:0},R2:{n:'Master Yi',r:1},B2:{n:'Lee Sin',r:1},B3:{n:'Ahri',r:2}},bans:[{s:'R',n:'Teemo'}]});reindex();update()}''',side)
  check(p.locator('[data-cp-open^="edit:"]').count()==5,'filled slots '+side)
  check(p.evaluate('turn(S.picks)==="R3"'),'initial turn '+side)
  p.locator('[data-cp-open="edit:B1"]').click();p.locator('.cp8-input').fill('Teemo');check(p.locator('[data-cp-value="Teemo"]').count()==0,'ban excluded '+side);p.locator('.cp8-input').fill('Darius');check(p.locator('[data-cp-value="Darius"]').count()==0,'duplicate excluded '+side);p.locator('[data-cp-close]').click()
  before=p.evaluate('JSON.stringify(Object.fromEntries(Object.entries(S.picks).filter(([k])=>k!=="B1")))');edit('B1','Fiora');check(p.evaluate('S.picks.B1.n==="Fiora"&&S.picks.B1.r===0&&turn(S.picks)==="R3"&&progress()===5'),'replace early '+side);check(before==p.evaluate('JSON.stringify(Object.fromEntries(Object.entries(S.picks).filter(([k])=>k!=="B1")))'),'preserve later picks '+side)
  k=side+'2';edit(k,'Vi');check(p.evaluate('(k)=>S.picks[k].n==="Vi"&&S.picks[k].r===1',k),'own pick role fixed '+side)
  check(p.evaluate('JSON.parse(localStorage.getItem(DRAFT82)).state.picks.B1.n==="Fiora"'),'draft save '+side)
  p.evaluate('''()=>{S.picks={B1:{n:'Garen',r:0},R1:{n:'Darius',r:0},R2:{n:'Master Yi',r:1},B2:{n:'Lee Sin',r:1},B3:{n:'Ahri',r:2},R3:{n:'Lux',r:2},R4:{n:'Jinx',r:3},B4:{n:'Ashe',r:3},B5:{n:'Braum',r:4},R5:{n:'Nautilus',r:4}};update()}''');check(p.evaluate('valid()&&confirmed()'),'full draft '+side);edit('B1','Fiora');check(p.evaluate('valid()&&confirmed()&&progress()===10&&!turn(S.picks)'),'edit completed '+side)
  for tab in ['build','play']:
   p.locator(f'button.nav[data-value="{tab}"]').click();check('Lỗi hiển thị' not in p.locator('#app').inner_text(),'downstream '+tab+' '+side)
 p.evaluate('''()=>{S=cp(DEFAULT);S.slot=5;S.depth=0;S.picks={B1:{n:'Gragas',r:-1},R1:{n:'Darius',r:0}};reindex();update()}''');edit('B1','Garen');check(p.evaluate('S.picks.B1.r===-1&&S.picks.B1.n==="Garen"'),'flex preserved')
 for width in (320,390,768,1280):
  p.set_viewport_size({'width':width,'height':844});p.locator('[data-cp-open="edit:B1"]').click();check(p.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'no overflow {width}');p.locator('[data-cp-close]').click()
 p.evaluate('''()=>{S=cp(DEFAULT);S.mode='quick';S.depth=0;S.picks={B1:{n:'Garen',r:0}};reindex();update()}''');p.locator('[data-cp-open="pick:B1"]').click();p.locator('.cp8-input').fill('Fiora');p.locator('[data-cp-value="Fiora"]').click();check(p.evaluate('S.picks.B1.n==="Fiora"&&S.picks.B1.r===0'),'quick unchanged');check(not errors,'no page errors');check(not requests,'offline');b.close()
print(json.dumps({'checks':len(checks),'passed':checks,'pageErrors':errors,'httpRequests':requests,'sha256':hashlib.sha256(src.read_bytes()).hexdigest()},ensure_ascii=False,indent=2))
