import hashlib,json,os,pathlib,time
from playwright.sync_api import sync_playwright
root=pathlib.Path.cwd()
f=pathlib.Path(os.environ['KIRA_HTML']).resolve()
out=pathlib.Path(os.environ['KIRA_OUTPUT'])
out.mkdir()
# Predeclared fixtures: same fixed-role composition; no bans, no pool, default depth 2.
quick={'B1':('Garen',0),'B2':('Master Yi',1),'B3':('Ahri',2),'B4':('Jinx',3),'B5':('Braum',4),
       'R1':('Darius',0),'R2':('Lee Sin',1),'R3':('Orianna',2),'R4':('Caitlyn',3),'R5':('Nautilus',4)}
draft={**quick,'B1':quick['B2'],'B2':quick['B1']}
# UI action count counts automation operations, not physical taps or keystrokes.
report={'schema':1,'testedCommit':os.environ['GITHUB_SHA'],'artifactSha256':hashlib.sha256(f.read_bytes()).hexdigest(),
        'scope':'Automated UI actions in Linux Chromium file origin; no human/device timing or native mobile certification. No bans, pool, or correction steps measured. Synthetic fixed-role fixture; no efficacy inference.',
        'fixtures':{'quick':quick,'draft':draft},'runs':[]}
with sync_playwright() as w:
    browser=w.chromium.launch(args=['--no-sandbox'])
    report['chromiumVersion']=browser.version
    for width,height in [(390,844),(1280,900)]:
        for mode in ('quick-direct','quick-guided','draft'):
            ctx=browser.new_context(viewport={'width':width,'height':height})
            p=ctx.new_page()
            p.set_default_timeout(10000)
            errors=[];requests=[];console_errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('console',lambda m:console_errors.append(m.text) if m.type=='error' else None)
            p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None)
            p.add_init_script("""window.__kiraScroll={events:0,distance:0,last:0};window.addEventListener('scroll',()=>{const s=window.__kiraScroll,y=window.scrollY;s.events++;s.distance+=Math.abs(y-s.last);s.last=y;},{passive:true});""")
            p.goto(f.as_uri(),wait_until='load')
            assert p.evaluate('location.protocol==="file:"')
            assert p.evaluate('S.depth===2&&S.weight===30&&progress()===0')
            assert p.evaluate('()=>{localStorage.setItem("__kira","1");const ok=localStorage.getItem("__kira")==="1";localStorage.removeItem("__kira");return ok}')
            actions=[];snapshots=[];states=[]
            start=time.perf_counter()
            def act(label,fn):
                t=time.perf_counter();fn()
                actions.append({'action':label,'ms':round((time.perf_counter()-t)*1000,2)})
            def click(s,label=None):act(label or s,lambda:p.locator(s).first.click())
            def select(s,v):act('select '+s+' '+v,lambda:p.locator(s).first.select_option(v))
            def search(n):
                act('search '+n,lambda:p.locator('.cp8-input').fill(n))
                act('choose '+n,lambda:p.locator('[data-cp-value]').filter(has_text=n).and_(p.locator('[data-cp-value='+json.dumps(n)+']')).click())
            def snapshot(label):
                # No extra UI interaction or scroll injection during timed snapshots.
                info=p.evaluate("""()=>{const d=stratDecision108(),app=document.querySelector('#app');const head=[...app.querySelectorAll('h2')].map(x=>({text:x.innerText,top:Math.round(x.getBoundingClientRect().top+scrollY)}));const rect=e=>e?Math.round(e.getBoundingClientRect().top+scrollY):null;return {picks:progress(),mode:S.mode,depth:S.depth,own:d?.c.n||null,complete:d?.c.complete||false,role:S.role,height:document.documentElement.scrollHeight,viewport:innerHeight,overflow:document.documentElement.scrollWidth>innerWidth,scroll:{...window.__kiraScroll},headings:head,boardY:head.find(x=>x.text==='Đội hình 5v5'||x.text==='Draft room')?.top??null,pickerY:rect(app.querySelector('[data-cp-open="currentPick"],[data-guide109]')),visibleTextChars:app.innerText.length,details:app.querySelectorAll('details').length,controls:{role:app.querySelectorAll('[data-field="role"]').length,side:app.querySelectorAll('[data-field="side"]').length,roleButtons:app.querySelectorAll('[data-act="set"][data-value^="role|"]').length,sideButtons:app.querySelectorAll('[data-act="set"][data-value^="side|"]').length},decision:d?{build:d.b.items,rune:d.b.rune,spell:d.b.spell,mission:d.q.mission,brief:stratBrief(),legal:validateRunes(d.b.rune,d.b.minor)}:null,renderError:app.innerText.includes('Lỗi hiển thị')};}""")
                assert not info['overflow'] and not info['renderError'], (mode,width,label)
                if info['decision']:
                    assert info['decision']['legal']
                    info['decision']['briefSha256']=hashlib.sha256(info['decision'].pop('brief').encode()).hexdigest()
                info.update(label=label,actions=len(actions),elapsedMs=round((time.perf_counter()-start)*1000,2))
                snapshots.append(info)
                states.append({'label':label,'state':p.evaluate('JSON.parse(JSON.stringify(S))')})
            snapshot('initial')
            if mode.startswith('quick'):
                select('[data-field="mode"]','quick')
                order=['B2','B1','R1','R2','B3','R3','B4','R4','B5','R5']
                # Guided order is taken from the actual open picker, and must match this fixture exactly once.
                if mode=='quick-guided':click('[data-guide109]','start continuous entry')
                for i in range(10):
                    k=p.evaluate('pickerActive8.key.slice(5)') if mode=='quick-guided' else order[i]
                    if mode=='quick-direct':click('[data-cp-open="pick:'+k+'"]','open '+k)
                    n,r=quick[k];search(n)
                    assert p.evaluate('k=>S.picks[k]',k)=={'n':n,'r':r}
                    if i==0:snapshot('own_pick')
                    if i==3:snapshot('partial_4')
            else:
                select('[data-field="slot"]','1')
                for i in range(10):
                    k=p.evaluate('turn(S.picks)')
                    n,r=draft[k]
                    if k!='B1':select('[data-field="recordRole83"]',str(r))
                    click('[data-cp-open="currentPick"]','open '+k);search(n)
                    assert p.evaluate('k=>S.picks[k]',k)=={'n':n,'r':r}
                    if i==0:snapshot('own_pick')
                    if i==3:snapshot('partial_4')
            snapshot('full_10')
            expected=quick if mode.startswith('quick') else draft
            assert p.evaluate('S.picks')=={k:{'n':n,'r':r} for k,(n,r) in expected.items()}
            assert snapshots[-1]['complete'], (mode,width,'incomplete')
            # Capture Draft / Build / Game Plan with actual navigation. Screenshots excluded from action time.
            p.screenshot(path=str(out/f'{mode}-{width}-draft.png'),full_page=True)
            for tab in ('build','play'):
                click('.nav[data-value="'+tab+'"]','navigate '+tab)
                snapshot(tab)
                p.screenshot(path=str(out/f'{mode}-{width}-{tab}.png'),full_page=True)
            assert snapshots[-1]['decision']==snapshots[-2]['decision']==snapshots[-3]['decision'], 'shared decision changed on navigation'
            assert not errors and not requests and not console_errors, (errors,requests,console_errors)
            report['runs'].append({'mode':mode,'viewport':[width,height],'actions':actions,'snapshots':snapshots,'states':states,'pageErrors':errors,'httpRequests':requests,'consoleErrors':console_errors})
            ctx.close()
    browser.close()
(out/'prematch_ux_baseline.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
# Print compact summary without full advice or screenshot payload.
summary={'schema':1,'testedCommit':report['testedCommit'],'artifactSha256':report['artifactSha256'],'chromiumVersion':report['chromiumVersion'],'scope':report['scope'],'runs':[]}
for row in report['runs']:
    summary['runs'].append({'mode':row['mode'],'viewport':row['viewport'],'snapshots':[{k:s[k] for k in ('label','picks','actions','elapsedMs','height','viewport','boardY','pickerY','visibleTextChars','details','scroll','controls')} for s in row['snapshots']],
                            'errors':len(row['pageErrors'])+len(row['consoleErrors']),'requests':len(row['httpRequests'])})
(out/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(summary,ensure_ascii=False))
