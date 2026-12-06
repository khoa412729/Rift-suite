"""Runtime lifecycle: compare actual UI actions and fixed snapshots against frozen v1c."""
from pathlib import Path
import hashlib,json,sys
from playwright.sync_api import sync_playwright
old,new=map(Path,sys.argv[1:3]);checks=[];errors=[];requests=[]
def ck(v,label):
    assert v,label
    checks.append(label)
shim='<script>window.testStore={};Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem(k){return testStore[k]??null},setItem(k,v){testStore[k]=String(v)},removeItem(k){delete testStore[k]}}});</script>'
with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);pages=[]
    for f in (old,new):
        p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
        p.set_default_timeout(5000)
        p.set_content(f.read_text().replace('<head>','<head>'+shim,1));pages.append(p)
    def snapshot(p):
        return p.evaluate("""()=>({html:document.getElementById('app').innerHTML,nav:document.getElementById('nav').innerHTML,state:S,brief:stratBrief(),guided:guided109,active:pickerActive8?.key||null,cacheClean:!active108&&frame108===null})""")
    def compare(label):
        a,z=[snapshot(p) for p in pages]
        ck(a==z,label+' exact UI/state/brief parity')
        ck(z['cacheClean'],label+' render cache cleared')
        ck('Lỗi hiển thị' not in z['html'],label+' no error panel')
    for side in ('B','R'):
        for p in pages:
            p.evaluate("""s=>{S=cp(DEFAULT);S.mode='quick';S.depth=0;S.side=s;S.role=1;guided109=false;pending82=null;reindex();update()}""",side)
        compare(side+' empty quick')
        for p in pages:
            ck(p.locator('button[data-act="nav"][data-value="build"]').last.is_disabled(),side+' build blocked before own pick')
            p.locator('[data-guide109]').click()
            ck(p.evaluate('pickerActive8?.key==="pick:"+S.side+"2"'),side+' guided own role first')
            p.locator('.cp8-input').fill('Master Yi')
            p.locator('[data-cp-value="Master Yi"]').click()
            ck(p.evaluate('guided109&&pickerActive8?.key==="pick:"+S.side+"1"'),side+' guided advances')
        compare(side+' first guided pick')
        for p in pages:
            ck(not p.locator('#app button[data-act="nav"][data-value="build"]').last.is_disabled(),side+' partial build available')
            p.locator('.cp8-input').fill('Garen');p.locator('[data-cp-value="Garen"]').click()
            ck(p.evaluate('guided109&&!!pickerActive8'),side+' guided continues')
            p.locator('[data-cp-close]').click()
            ck(p.evaluate('!guided109&&!pickerActive8'),side+' guided cancel')
        compare(side+' cancel after second pick')
        for p in pages:
            p.locator('[data-cp-open="pick:'+side+'1"]').click()
            p.locator('.cp8-input').fill('Fiora');p.locator('[data-cp-value="Fiora"]').click()
            ck(p.evaluate('!guided109&&!pickerActive8&&S.picks[S.side+"1"].n==="Fiora"'),side+' manual replace no restart')
        compare(side+' manual replacement')
        for tab in ('build','play','data','draft'):
            for p in pages:p.locator('.nav[data-value="'+tab+'"]').click()
            compare(side+' navigation '+tab)
        for p in pages:
            p.locator('[data-cp-clear="pick:'+side+'2"]').click()
            ck(p.evaluate('!stratDecision108()&&!guided109&&!pickerActive8'),side+' own deletion clears advice')
        compare(side+' own deletion')
    # Actual S-draft page at a partial own pick and complete legal draft.
    for complete in (False,True):
        for p in pages:
            p.evaluate("""full=>{S=cp(DEFAULT);S.mode='draft';S.side='B';S.role=1;S.slot=2;S.depth=0;S.picks={B1:{n:'Garen',r:0},R1:{n:'Darius',r:0},R2:{n:'Vi',r:1},B2:{n:'Master Yi',r:1}};if(full)Object.assign(S.picks,{B3:{n:'Ahri',r:2},R3:{n:'Orianna',r:2},R4:{n:'Jinx',r:3},B4:{n:'Ashe',r:3},B5:{n:'Lulu',r:4},R5:{n:'Nautilus',r:4}});reindex();update()}""",complete)
        compare('S-draft '+str(complete))
        for p in pages:
            ck(p.locator('#app').inner_text().count('Pre-game briefing')==1,'single briefing')
            p.locator('[data-cp-open="edit:B1"]').click();p.locator('.cp8-input').fill('Fiora');p.locator('[data-cp-value="Fiora"]').click()
        compare('S-draft edit '+str(complete))
    ck(not errors,'no JS errors');ck(not requests,'offline');b.close()
print(json.dumps({'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'baselineSha256':hashlib.sha256(old.read_bytes()).hexdigest(),'checks':len(checks),'passed':checks,'pageErrors':errors,'httpRequests':requests},ensure_ascii=False,indent=2))
