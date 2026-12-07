from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json,hashlib
src=Path(sys.argv[1]); checks=[]; errors=[]; requests=[]
def check(x,msg):
 assert x,msg;checks.append(msg)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,accept_downloads=True);p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None);p.set_default_timeout(5000)
 p.set_content(src.read_text().replace('<head>','<head><script>window.testStore={};Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(k){return testStore[k]??null},setItem(k,v){testStore[k]=String(v)},removeItem(k){delete testStore[k]}}});</script>',1))
 def nav(t):p.locator(f'.nav[data-value="{t}"]').click()
 def field(k):return p.locator(f'[data-field="{k}"]')
 def summary(k):return p.locator(f'#{k}>summary')
 def open_(k):
  if not p.locator(f'#{k}').evaluate('(d)=>d.open'):summary(k).click()
 check(p.locator('.nav').all_text_contents()==['01Draft','02Build','03Game Plan','04Dữ liệu'],'four tabs')
 check(p.evaluate('S.mode==="draft"&&S.weight===30&&progress()===0&&!("risk" in S)'),'fresh defaults')
 check(p.locator('#match-setup1163').evaluate('(d)=>d.open'),'setup open before pick');check(not p.locator('#advanced-setup1163').evaluate('(d)=>d.open'),'advanced collapsed')
 field('side').select_option('R');field('role').select_option('1');field('slot').select_option('2');check(p.evaluate('S.side==="R"&&S.role===1&&S.slot===2'),'inline config changes')
 open_('advanced-setup1163');field('depth').select_option('0');field('weight').evaluate('(e)=>{e.value=45;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));}');check(p.evaluate('S.weight===45&&S.depth===0'),'inline advanced changes');check(p.locator('#advanced-setup1163').evaluate('(d)=>d.open'),'advanced stays open')
 p.locator('[data-cp-open="intent"]').click();p.locator('.cp8-input').fill('Master Yi');p.locator('[data-cp-value="Master Yi"]').click();check(p.evaluate('S.intent==="Master Yi"'),'intent in draft');check(p.locator('[data-cp-open="poolAdd"]').count()==0,'pool absent draft')
 nav('data');check(p.locator('[data-cp-open="poolAdd"]').count()==1,'pool in data');check(p.locator('[data-cp-open="intent"]').count()==0,'intent absent data');check(p.locator('#csv').count()==1,'maintenance retained')
 p.locator('[data-cp-open="poolAdd"]').click();p.locator('.cp8-input').fill('Master Yi');p.locator('[data-cp-value="Master Yi"]').click();field('pool:Master Yi').select_option('3');field('onlyPool').check();check(p.evaluate('S.pool["Master Yi"]===3&&S.onlyPool'),'pool management')
 nav('draft');check(p.evaluate('S.side==="R"&&S.role===1&&S.slot===2&&S.weight===45&&S.intent==="Master Yi"'),'nav preserves config');check('Giới hạn pool' in summary('match-setup1163').inner_text(),'pool filter summary')
 p.locator('[data-cp-open="currentPick"]').click();p.locator('.cp8-input').fill('Garen');p.locator('[data-cp-value="Garen"]').click();check(p.evaluate('progress()===1'),'record pick');check(not p.locator('#match-setup1163').evaluate('(d)=>d.open'),'setup auto collapses after pick')
 heads=p.locator('#app h2').all_text_contents();check(heads.index('Enemy pick possibilities')<heads.index('Draft room') if 'Enemy pick possibilities' in heads else any('recommend' in x.lower() for x in heads),'recommendation ahead of board')
 open_('match-setup1163');check(field('side').is_disabled() and field('role').is_disabled() and field('slot').is_disabled(),'locked fields explicit');open_('advanced-setup1163');before=p.evaluate('JSON.stringify(S.picks)');field('depth').select_option('1');check(before==p.evaluate('JSON.stringify(S.picks)'),'depth retains picks');check(p.locator('#match-setup1163').evaluate('(d)=>d.open'),'setup stays open when editing')
 p.once('dialog',lambda d:d.dismiss());field('mode').select_option('quick');check(p.evaluate('S.mode==="draft"&&progress()===1'),'cancel mode preserves picks');check(field('mode').input_value()=='draft','cancel resets control')
 nav('data');nav('draft');check(before==p.evaluate('JSON.stringify(S.picks)'),'tab roundtrip keeps picks');check(p.evaluate('validateState({...cp(DEFAULT),tab:"settings"}).tab==="draft"'),'old settings tab migration')
 p.once('dialog',lambda d:d.accept());field('mode').select_option('quick');check(p.evaluate('S.mode==="quick"&&progress()===0'),'confirmed mode clears');check(field('slot').count()==0,'quick hides slot');field('role').select_option('2');check(p.evaluate('S.role===2&&S.intent===""'),'role clears incompatible intent')
 for width in (320,390,768,1280):
  p.set_viewport_size({'width':width,'height':844})
  for t in ('draft','build','play','data'):
   nav(t);check(p.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'no overflow {width} {t}');check('Lỗi hiển thị' not in p.locator('#app').inner_text(),f'render {width} {t}')
 # pending draft protection on mode switch
 p.evaluate('''()=>{S=cp(DEFAULT);S.depth=0;S.picks={B1:{n:'Garen',r:-1}};S.slot=2;reindex();update();restore();render()}''');check(p.evaluate('!!pending82&&progress()===0'),'pending draft');open_('match-setup1163');p.once('dialog',lambda d:d.dismiss());field('mode').select_option('quick');check(p.evaluate('!!pending82&&S.mode==="draft"'),'pending protected');p.locator('[data-act="resume82"]').click();check(p.evaluate('progress()===1&&S.picks.B1.n==="Garen"'),'resume remains functional')
 check(not errors,'no page errors');check(not requests,'offline');b.close()
print(json.dumps({'checks':len(checks),'passed':checks,'pageErrors':errors,'httpRequests':requests,'sha256':hashlib.sha256(src.read_bytes()).hexdigest()},ensure_ascii=False,indent=2))
