"""LC-05C paired native interaction and accessibility checks. No runtime edits."""
import hashlib,json,os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
baseline,candidate,out=map(Path,sys.argv[1:4])
out.mkdir(parents=True,exist_ok=True)
expected=['971519221a25b647468d95418c4ac007facd32097252c0636f9737725b1e49c6','b64c30a435af20f850189abbe3970085cd6d69ba7c76ad5c9e8fe40849612161']
report={'schema':1,'testedCommit':os.environ.get('GITHUB_SHA'),'scope':'Linux Chromium actual file origin, automated interaction; not physical device or comprehensive WCAG review','runs':[]}
for f,h in zip((baseline,candidate),expected):
    assert hashlib.sha256(f.read_bytes()).hexdigest()==h
with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    report['chromium']=b.version
    for f,h in zip((baseline,candidate),expected):
      for width in (320,390,768,1280):
        ctx=b.new_context(viewport={'width':width,'height':844},accept_downloads=True)
        p=ctx.new_page()
        p.set_default_timeout(10000)
        errors=[];requests=[];checks=[];states=[];focus=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
        p.on('dialog',lambda d:d.accept())
        def ck(v,m):
            assert v,(h,width,m)
            checks.append(m)
        def click(s):p.locator(s).first.click()
        def choose(k,n):
            click('[data-cp-open='+json.dumps(k)+']')
            p.locator('.cp8-input').fill(n)
            click('[data-cp-value='+json.dumps(n)+']')
        def state(label):
            states.append({'label':label,'value':p.evaluate('JSON.parse(JSON.stringify(S))')})
        p.goto(f.resolve().as_uri())
        ck(p.evaluate('location.protocol==="file:"'),'actual file origin')
        ck(p.evaluate('S.version===91'),'schema 91')
        trigger=p.locator('[data-cp-open="ban"]')
        trigger.focus();p.keyboard.press('Enter')
        ck(p.evaluate('document.activeElement.classList.contains("cp8-input")'),'keyboard Enter opens picker and focuses search')
        p.keyboard.press('Escape')
        ck(p.evaluate('document.activeElement.dataset.cpOpen==="ban"'),'Escape restores opener focus')
        choose('ban','Teemo');ck(p.evaluate('S.bans.some(b=>b.n==="Teemo"&&b.s==="B")'),'ban');state('ban')
        click('[data-act="unban"]');ck(p.evaluate('S.bans.length===0'),'unban');state('unban')
        p.locator('[data-field="recordRole83"]').select_option('-1')
        choose('currentPick','Gragas');ck(p.evaluate('S.picks.B1.n==="Gragas"&&S.picks.B1.r===-1'),'flex partial pick');state('flex')
        choose('edit:B1','Garen');ck(p.evaluate('S.picks.B1.n==="Garen"&&S.picks.B1.r===-1'),'flex edit retains role');state('edit')
        click('[data-act="undo"]');ck(p.evaluate('progress()===0'),'undo pick');state('undo')
        click('.nav[data-value="data"]');choose('poolAdd','Master Yi')
        p.locator('[data-field="pool:Master Yi"]').select_option('3')
        p.locator('[data-field="onlyPool"]').check()
        ck(p.evaluate('S.pool["Master Yi"]===3&&S.onlyPool'),'pool mastery and onlyPool');state('pool')
        with p.expect_download() as d:click('header [data-act="export"]')
        exported=json.loads(Path(d.value.path()).read_text())
        ck(exported['version']==91 and exported['pool']['Master Yi']==3 and exported['onlyPool'],'save export exact schema and personalization')
        p.locator('[data-field="pool:Master Yi"]').select_option('1')
        p.locator('[data-field="onlyPool"]').uncheck()
        p.locator('#loadfile').set_input_files(str(d.value.path()))
        ck(p.evaluate('S.version===91&&S.pool["Master Yi"]===3&&S.onlyPool'),'save import restores personalization');state('import')
        # Fixed full-draft fixture for layout and reading order; direct state setup is not a UI pick test.
        p.evaluate("""()=>{S=cp(DEFAULT);Object.assign(S,{mode:'quick',role:1,depth:0,picks:{B1:{n:'Garen',r:0},B2:{n:'Master Yi',r:1},B3:{n:'Ahri',r:2},B4:{n:'Jinx',r:3},B5:{n:'Braum',r:4},R1:{n:'Darius',r:0},R2:{n:'Lee Sin',r:1},R3:{n:'Orianna',r:2},R4:{n:'Caitlyn',r:3},R5:{n:'Nautilus',r:4}},tab:'draft'});reindex();update()}""")
        ck(p.evaluate('progress()===10&&!!localStorage.getItem(DRAFT82)'),'native draft saved')
        p.reload();ck(p.evaluate('!!pending82&&!progress()'),'native reload pending')
        click('[data-act="resume82"]');ck(p.evaluate('progress()===10&&stratContext().n==="Master Yi"'),'native resume exact draft')
        for tab in ('draft','build','play','data'):
            click('.nav[data-value='+json.dumps(tab)+']')
            ck(p.evaluate('document.documentElement.scrollWidth<=innerWidth'),'no horizontal overflow '+tab)
            ck('Lỗi hiển thị' not in p.locator('#app').inner_text(),'render '+tab)
        click('.nav[data-value="play"]')
        panels=p.evaluate("""()=>[...document.querySelectorAll('#app .panel')].map(e=>({heading:e.querySelector('h2,h3')?.innerText||'',y:Math.round(e.getBoundingClientRect().top+scrollY),order:getComputedStyle(e).order})).filter(e=>e.heading)""")
        # Log real keyboard sequence; native Tab, not DOM-only inferred order.
        p.locator('header [data-act="export"]').focus()
        for _ in range(100):
            p.keyboard.press('Tab')
            v=p.evaluate("""()=>{let e=document.activeElement;return {tag:e.tagName,text:(e.innerText||e.getAttribute('aria-label')||e.getAttribute('title')||'').slice(0,100),panel:e.closest('.panel')?.querySelector('h2,h3')?.innerText||'',visible:e.getClientRects().length>0,y:Math.round(e.getBoundingClientRect().top+scrollY)}}""")
            focus.append(v)
            if v['tag']=='BODY':break
        p.screenshot(path=str(out/(h[:8]+'-'+str(width)+'-plan.png')),full_page=True)
        if h==expected[1]:
            # Narrow viewport: a single meaningful visual sequence must match DOM order.
            if width<=700:
                selected=[v for v in panels if any(v['heading'].startswith(t) for t in ('Briefing','Threats','Kế hoạch theo giai đoạn','Objective setup'))]
                ck([v['heading'] for v in selected]==[v['heading'] for v in sorted(selected,key=lambda v:v['y'])] and selected[1]['heading'].startswith('Threats'),'mobile meaningful DOM order matches visual order')
            # Breakpoint changes must move the same section, not duplicate or recompute it.
            p.evaluate("window.__qaThreat=document.querySelector('[data-prematch-threat]');window.__qaPlanState=JSON.stringify(S);window.__qaPlanDecision=JSON.stringify(stratDecision108())")
            p.locator('header [data-act="export"]').focus()
            for w2 in (1280,390,768,320,700,701):
                p.set_viewport_size({'width':w2,'height':844})
                p.wait_for_function("(mobile)=>{let e=document.querySelector('[data-prematch-threat]'),g=e?.closest('.prematch-plan-grid');return e===window.__qaThreat&&e.parentElement===(mobile?g.children[0]:g.children[1])}",arg=w2<=700)
                ck(p.evaluate("document.querySelectorAll('[data-prematch-threat]').length===1&&JSON.stringify(S)===window.__qaPlanState&&JSON.stringify(stratDecision108())===window.__qaPlanDecision&&document.activeElement.matches('header [data-act=export]')&&document.documentElement.scrollWidth<=innerWidth"),'breakpoint identity/state/decision/focus '+str(w2))
            p.set_viewport_size({'width':width,'height':844})
        ck(not errors and not requests,'offline no page errors')
        report['runs'].append({'sha256':h,'width':width,'checks':checks,'states':states,'exported':exported,'panels':panels,'focus':focus,'errors':errors,'requests':requests})
        ctx.close()
    b.close()
for x,y in zip(report['runs'][:4],report['runs'][4:]):
    assert x['width']==y['width']
    assert x['states']==y['states'] and x['exported']==y['exported'],('semantic parity',x['width'])
def sequence(row):
    names=['Briefing','Threats','Kế hoạch theo giai đoạn','Objective setup']
    selected=[p for p in row['panels'] if any(p['heading'].startswith(n) for n in names)]
    return {'dom':[p['heading'] for p in selected],'visual':[p['heading'] for p in sorted(selected,key=lambda p:p['y'])]}
report['readingOrder']=[{'sha256':r['sha256'],'width':r['width'],**sequence(r)} for r in report['runs']]
report['interactionParity']='PASS'
report['readingOrderReview']='SCOPED_MOBILE_DOM_ORDER_PASS; not blanket accessibility certification; desktop independent columns retained.'
(out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps({'interactionParity':report['interactionParity'],'runs':len(report['runs']),'checks':[len(r['checks']) for r in report['runs']],'readingOrder':report['readingOrder']},ensure_ascii=False))
