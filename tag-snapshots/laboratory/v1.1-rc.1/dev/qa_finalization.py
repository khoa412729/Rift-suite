from pathlib import Path
import hashlib,json
from playwright.sync_api import sync_playwright
P=Path(__file__).resolve().parents[1];H=P/'Rift_Laboratory_v1_1_preview.html';Q=P/'qa/v11';checks=[];errors=[]
def ck(v,n):
 assert v,n
 checks.append(n)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);c=b.new_context(offline=True,viewport={'width':1440,'height':900});p=c.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(H.read_text());p.set_default_timeout(3000)
 ck(p.evaluate('Object.isFrozen(RESEARCH_AUDIT)&&Object.isFrozen(RESEARCH_AUDIT.items)&&Object.isFrozen(RESEARCH_AUDIT.items[0])'),'audit immutable')
 p.locator('summary').filter(has_text='Choose champion').click();p.locator('#rw-champion-search').fill('Lux');button=p.locator('#rw-champion-cards button').filter(has_text='Lux');button.focus();button.press('Enter');ck(p.evaluate('rwDraft.n')=='Lux','keyboard champion select');ck(p.evaluate('document.activeElement.dataset.rwAct.startsWith("pick-champ-")'),'focus restored after rerender')
 p.locator('#rw-item-search-A').fill('Rabadon');button=p.locator('#rw-item-cards-A button').first;button.focus();button.press('Enter');ck(p.evaluate('rwDraft.itemsA.length===1'),'keyboard item select');ck(p.evaluate('document.activeElement.dataset.rwAct.startsWith("pick-item-")'),'item focus retained')
 p.locator('#nav [data-rw-act=go-knowledge]').focus();p.locator('#nav [data-rw-act=go-knowledge]').press('Enter');ck(p.evaluate('document.activeElement.tagName==="H1"'),'new route heading focus');p.locator('#rw-audit-search').fill('Nashor');p.locator('#rw-audit-type').select_option('items');p.locator('#rw-knowledge-champion').select_option('Ahri');p.evaluate('rwRender()');ck(p.locator('#rw-audit-search').input_value()=='Nashor' and p.locator('#rw-audit-type').input_value()=='items' and p.locator('#rw-knowledge-champion').input_value()=='Ahri','knowledge filters preserved')
 ck(p.evaluate('''()=>{const x=ResearchAPI.compare({...defaultLabR3('Lux'),allowBaseline:true,mode:'auto',seconds:4,itemsA:[],runesA:[]}).A,l=ResearchAPI.ledger(x);return l.outgoing.length>0&&l.outgoing.every(e=>l.native.some(n=>n.id===e.packetId&&n.values.rowIndex===e.index))}'''),'exact packet ID links to native trace')
 ck(p.evaluate('''()=>{let l=ResearchAPI.ledger({result:{rows:[{kind:'heal',name:'test',t:0}],traceEvents:[{id:'e',kind:'packet',values:{rowIndex:0,ability:true,damageKind:'heal'}}]}});return l.outgoing[0].nativeCategory==='healing-potential'&&l.outgoing[0].packetId==='e'}'''),'healing category wins over ability origin')
 ck(p.evaluate('''()=>{let m=ResearchAPI.metrics({result:{status:'partial'}});return Object.values(m).every(x=>x===null)}'''),'unknown metrics serialize explicitly as null');ck(not errors,'no uncaught browser errors');p.screenshot(path=str(Q/'finalization_keyboard.png'));b.close()
(Q/'finalization.json').write_text(json.dumps({'status':'PASS','checks':checks,'assertions':len(checks),'html_sha256':hashlib.sha256(H.read_bytes()).hexdigest()},indent=2));print(len(checks),'PASS')
