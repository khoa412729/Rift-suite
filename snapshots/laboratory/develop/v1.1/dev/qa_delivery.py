"""Standalone delivery smoke, bounded accessibility audit and timing observations."""
from time import perf_counter
from playwright.sync_api import Error
import json


def delivery_audit(browser, html, check):
    context = browser.new_context(offline=True, accept_downloads=True, viewport={'width':390,'height':844})
    errors, requests = [], []
    def page():
        p = context.new_page()
        p.set_default_timeout(3000)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('request', lambda r: requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
        return p
    p = page()
    try:
        start=perf_counter()
        try:
            p.goto(html.resolve().as_uri(), wait_until='load')
            origin={'status':'PASS','scheme':'file'}
        except Error as e:
            if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(e):
                raise
            origin={'status':'BLOCKED','scheme':'file','reason':'Browser policy ERR_BLOCKED_BY_ADMINISTRATOR'}
            p.close(); p=page(); p.set_content(html.read_text())
        check(p.locator('h1').inner_text()=='Build Lab','offline standalone opens default Build Lab')
        load_ms=round((perf_counter()-start)*1000,2)
        audit=[]
        for route in ('builds','combat','knowledge','diagnostics'):
            ms=p.evaluate('''v=>{const t=performance.now();rwGo(v);document.documentElement.getBoundingClientRect();return performance.now()-t}''',route)
            detail=p.evaluate('''()=>{const all=[...document.querySelectorAll('.rw-root input,.rw-root select,.rw-root textarea')],visible=all.filter(e=>e.getClientRects().length&&!e.disabled),missing=visible.filter(e=>!e.labels?.length&&!e.getAttribute('aria-label')&&!e.getAttribute('aria-labelledby'));return {controls:visible.length,missingNames:missing.map(e=>e.id||e.dataset.rw||e.outerHTML.slice(0,120)),domNodes:document.querySelectorAll('.rw-root *').length,headings:document.querySelectorAll('.rw-root h1').length}}''')
            check(detail['headings']==1 and not detail['missingNames'],'named visible inputs and unique primary heading '+route)
            check(p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'offline 390px document fits '+route)
            audit.append(dict(route=route,render_ms=round(ms,2),**detail))
        p.evaluate("rwDraft=ResearchAPI.sessionState({...defaultLabR3('Lux'),level:15,mode:'script',text:'0 Q 1',allowBaseline:true,compare:true,itemsA:[],itemsB:['Long Sword'],runesA:[],runesB:[]});rwGo('combat')")
        t=perf_counter();p.locator('[data-rw-act=run]').click();run_ms=round((perf_counter()-t)*1000,2)
        check(p.evaluate("rwCurrent()&&rwReport.A.result.status==='partial'&&rwReport.B.result.status==='partial'"),'offline standalone A/B combat')
        with p.expect_download() as event:p.locator('#rw-export').click()
        with open(event.value.path(),encoding='utf-8') as f:export=json.load(f)
        check(export==p.evaluate('rwReport'),'offline standalone export equals current report')
        if origin['status']=='PASS':
            p.reload(wait_until='load')
            check(p.locator('h1').inner_text()=='Build Lab' and p.evaluate('rwReport===null'),'file origin reload resets session')
        check(not requests and not errors,'offline standalone no HTTP requests or uncaught errors')
        return {'file_origin':origin,'workflow_status':'PASS','http_requests':requests,'page_errors':errors,'accessibility_scope':'visible native form controls and primary headings only; not WCAG certification','routes':audit,'timing_scope':'single observed headless run; no performance threshold or device claim','load_ms':load_ms,'run_and_render_ms':run_ms,'runtime_bytes':html.stat().st_size}
    finally:
        context.close()
