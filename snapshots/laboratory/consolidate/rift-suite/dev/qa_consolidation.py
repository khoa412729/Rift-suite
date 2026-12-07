from pathlib import Path
from playwright.sync_api import sync_playwright
import json,hashlib
P=Path(__file__).resolve().parents[1]; H=P/'Rift_Laboratory_v1_1_preview.html'; Q=P/'qa/v11'; checks=[]; errors=[]
def ck(x,name):
 assert x,name
 checks.append(name)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);p=b.new_page(viewport={'width':1440,'height':900});p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(3000);p.set_content(H.read_text())
 ck(p.evaluate('''()=>{const seen=new WeakSet();function all(x){if(!x||typeof x!=='object'||seen.has(x))return true;seen.add(x);return Object.isFrozen(x)&&Object.values(x).every(all)}return KDB===FOUNDATION&&all(KDB)&&!Reflect.set(KDB,'targetPatch','wrong')}'''),'recursive core freeze and immutable identity')
 ck(p.evaluate('LAB_IDENTITY.coreSHA256')==hashlib.sha256((P/'core/Rift_Data_Pack_7_3g_v10_4_5_R2.json').read_bytes()).hexdigest(),'actual core SHA in identity')
 ck(p.evaluate('''()=>{let s={...rwDraft,allowBaseline:true,compare:true,runesA:['invalid'],runesB:['invalid']};let r=ResearchAPI.compare(s);return r.A.build==='A'&&r.B.build==='B'&&!!r.A.error&&!!r.B.error&&r.identity.coreSHA256===LAB_IDENTITY.coreSHA256&&!('runes'in r.config)&&JSON.parse(ResearchAPI.signature(s)).identity.modelSHA256===LAB_IDENTITY.modelSHA256}'''),'symmetric build errors and identity-bound session signature')
 ck(p.evaluate('''()=>{let s={...rwDraft,allowBaseline:true,compare:true,seconds:NaN};let r=ResearchAPI.compare(s);return !!r.A.error&&!!r.B.error}'''),'invalid scenario rejected symmetrically')
 p.locator('#nav [data-rw-act="go-combat"]').click();p.locator('[data-rw-act="research-survive"]').click();ck(p.evaluate('rwDraft.preset==="survive"&&rwDraft.defEnabled'),'survival preset selected')
 p.locator('[data-rw=defEnabled]').evaluate("e=>{e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}))}");ck(p.evaluate('rwDraft.preset==="custom"&&rwDraft.presetOrigin==="survive"&&!rwDraft.defEnabled'),'manual scenario edit clears preset and preserves origin')
 before=p.evaluate('ResearchAPI.signature(rwDraft)');p.locator('#labSwitchR3').click();p.screenshot(path=str(Q/'settings_desktop.png'));p.locator('[data-rw-act="legacy-labs"]').click();ck(p.locator('h1').inner_text()=='Economy & purchase','direct economy route');ck('Draft Room' not in p.locator('#nav').inner_text() and 'Gameplan' not in p.locator('#nav').inner_text(),'no strategy navigation');ck(p.locator('#app').inner_text().find('Baseline purchase order')>=0,'actual baseline purchase order');p.screenshot(path=str(Q/'economy_desktop.png'))
 p.set_viewport_size({'width':390,'height':844});p.screenshot(path=str(Q/'economy_390.png'));overflow=p.evaluate('document.documentElement.scrollWidth')
 p.locator('#rw-back-main').click();ck(p.evaluate('ResearchAPI.signature(rwDraft)')==before,'return preserves research session');ck(not errors,'zero uncaught browser errors');b.close()
(Q/'consolidation.json').write_text(json.dumps({'status':'PASS','checks':checks,'assertions':len(checks),'economy_mobile_scrollWidth':overflow,'html_sha256':hashlib.sha256(H.read_bytes()).hexdigest()},indent=2));print(len(checks),'PASS, economy mobile width',overflow)
