"""Narrow behavioral parity against the exact pre-refactor v1c checkpoint."""
import hashlib, json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
old,new=map(Path,sys.argv[1:3])
root=Path(__file__).resolve().parent.parent
fixture=json.loads((root/'qa/v1a_fixture_reference.json').read_text())['fixture']
checks=[]
errors=[]
requests=[]
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    pages=[]
    for file in (old,new):
        page=browser.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
        page.set_content(file.read_text().replace('<head>','<head><script>Object.defineProperty(window,"localStorage",{value:{getItem(){return null},setItem(){},removeItem(){}}});</script>',1))
        pages.append(page)
    script="""x=>{S=validateState({...cp(DEFAULT),...x});reindex();let c=stratContext();return {decision:stratDecision108(),brief:stratBrief(),mode:stratModeFor(c.ac,c.ec,c.fixed),rank:stratRank(c),plans:NAMES.flatMap(n=>roles(n).map(r=>[n,r,planFor(n,r,c.a,c.e,'adaptive'),planFor(n,r,c.a,c.e,'base')]))}}"""
    cases=[fixture,{**fixture,'buildMode':'base'},{**fixture,'plans':{'Master Yi:1':'bruiser'}}]
    for role in range(5):
        for side in ('B','R'):
            for weight in (0,30,100):
                cases.append({'mode':'quick','side':side,'role':role,'weight':weight,'picks':{},'depth':0})
    for i,case in enumerate(cases):
        a,b=[p.evaluate(script,case) for p in pages]
        assert a==b, f'parity differs in case {i}'
        checks.append(i)
    assert not errors, errors
    assert not requests, requests
    browser.close()
print(json.dumps({'sha256':hashlib.sha256(new.read_bytes()).hexdigest(),'baselineSha256':hashlib.sha256(old.read_bytes()).hexdigest(),'matchedCases':len(checks),'pageErrors':errors,'requests':requests}))
