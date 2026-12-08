"""Extended scoped actual UI baseline; no human or strategic acceptance."""
import argparse, hashlib, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument('html',type=Path)
p.add_argument('report',type=Path)
p.add_argument('--expected-sha256',default='b64c30a435af20f850189abbe3970085cd6d69ba7c76ad5c9e8fe40849612161')
a=p.parse_args()
h=hashlib.sha256(a.html.read_bytes()).hexdigest()
assert h==a.expected_sha256,(h,a.expected_sha256)
report={'artifactSha256':h,'scope':'native scripted actual UI, not human or empirical acceptance','scenarios':[]}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    report['browser']=b.version
    for name,w,ht in [('quick_partial',390,844),('guided_full',390,844),('sdraft',1280,800),('pool_save',390,844)]:
        r={'name':name,'viewport':[w,ht],'actions':0,'checks':[],'errors':[],'httpRequests':[],'views':{}}
        report['scenarios'].append(r)
        ctx=b.new_context(viewport={'width':w,'height':ht},accept_downloads=True)
        pg=ctx.new_page()
        pg.set_default_timeout(5000)
        pg.on('pageerror',lambda e:r['errors'].append(str(e)))
        pg.on('request',lambda q:r['httpRequests'].append(q.url) if q.url.startswith(('http:','https:')) else None)
        t=None
        try:
            pg.goto(a.html.resolve().as_uri(),wait_until='load')
            r['origin']='file'
            t=time.monotonic()
            def check(n,c):
                r['checks'].append({'name':n,'pass':bool(c)})
                assert c,n
            def click(s):
                pg.locator(s).first.click()
                r['actions']+=1
            def sel(s,v):
                pg.locator(s).select_option(v)
                r['actions']+=1
            def choose(n):
                pg.get_by_role('textbox',name='Tìm tên champion').fill(n)
                r['actions']+=1
                click(f'[data-cp-value="{n}"]')
            def slot(k,n):
                check(k+' '+n,n in pg.locator(f'[data-cp-open="pick:{k}"]').inner_text())
            def pick(k,n):
                click(f'[data-cp-open="pick:{k}"]')
                choose(n)
                slot(k,n)
            def nav(n):
                click(f'button.nav[data-value="{n}"]')
            def snap(n):
                body=pg.locator('body').inner_text()
                r['views'][n]={'text':body,'height':pg.evaluate('document.documentElement.scrollHeight'),'scrollY':pg.evaluate('scrollY'),'words':len(body.split())}
                if n=='play':
                    r['views'][n]['decision']=pg.evaluate('()=>{const d=stratDecision108();return {mission:d.q.mission,win:d.q.win,brief:stratBrief()}}')
                    r['views'][n]['paragraphs']=pg.locator('.prematch-plan-grid > .stack').first.locator('section.panel').first.locator('p').all_text_contents()
            if name!='sdraft':
                sel('select[data-field="mode"]','quick')
            if name=='quick_partial':
                for k,n in [('B1','Garen'),('R1','Jax'),('R2','Rammus'),('R3','Galio')]:
                    pick(k,n)
                snap('recommendations')
                pick('R1','Malphite')
                pick('B2','Master Yi')
                snap('corrected')
                nav('build')
                snap('build')
                nav('play')
                snap('play')
                check('own champion across views',all('Master Yi' in r['views'][v]['text'] for v in ['build','play']))
            elif name=='guided_full':
                click('[data-guide109]')
                for k,n in [('B2','Master Yi'),('B1','Garen'),('R1','Jax'),('R2','Rammus'),('B3','Ahri'),('R3','Galio'),('B4','Jinx'),('R4','Ashe'),('B5','Lulu'),('R5','Braum')]:
                    choose(n)
                    slot(k,n)
                snap('draft')
                check('all slots filled',pg.locator('[data-guide109]').is_disabled())
                nav('build')
                snap('build')
                nav('play')
                snap('play')
            elif name=='sdraft':
                click('[data-cp-open="ban"]')
                choose('Rammus')
                snap('ban')
                check('ban visible',pg.locator('[data-act="unban"][data-value="Rammus"]').is_visible())
                click('[data-act="unban"][data-value="Rammus"]')
                check('unban',not pg.locator('[data-act="unban"][data-value="Rammus"]').count())
                click('[data-cp-open="ban"]')
                choose('Rammus')
                for n in ['Garen','Jax','Ahri','Galio','Jinx','Ashe','Lulu','Braum','Master Yi']:
                    click('[data-cp-open="currentPick"]')
                    choose(n)
                snap('draft')
                check('own pick','Master Yi' in pg.locator('body').inner_text())
                check('9 picks','9/10 picks' in pg.locator('body').inner_text())
                click('[data-act="undo"]')
                snap('undo')
                check('8 picks','8/10 picks' in pg.locator('body').inner_text())
                click('[data-cp-open="currentPick"]')
                choose('Master Yi')
                click('[data-cp-open="currentPick"]')
                choose('Skarner')
                snap('full')
                check('10 picks','10/10 picks' in pg.locator('body').inner_text())
                nav('build')
                snap('build')
                nav('play')
                snap('play')
            else:
                nav('data')
                click('[data-cp-open="poolAdd"]')
                choose('Master Yi')
                sel('select[data-field="pool:Master Yi"]','3')
                click('[data-field="onlyPool"]')
                nav('draft')
                snap('restricted')
                pick('B2','Master Yi')
                nav('data')
                with pg.expect_download() as d:
                    click('button[data-act="export"]')
                f=Path(d.value.path())
                save=json.loads(f.read_text())
                check('save schema 91',save.get('version')==91)
                check('pool saved',save.get('pool',{}).get('Master Yi')==3 and save.get('onlyPool') is True)
                check('pick saved',save.get('picks',{}).get('B2',{}).get('n')=='Master Yi')
                snap('data')
                nav('draft')
                click('[data-cp-clear="pick:B2"]')
                check('pick cleared','Master Yi' not in pg.locator('[data-cp-open="pick:B2"]').inner_text())
                nav('data')
                with pg.expect_file_chooser() as fc:
                    click('[data-act="import"]')
                fc.value.set_files(str(f))
                nav('draft')
                slot('B2','Master Yi')
                snap('restored')
                pg.reload(wait_until='load')
                check('draft resume available',pg.locator('[data-act="resume82"]').is_visible())
                click('[data-act="resume82"]')
                slot('B2','Master Yi')
                snap('resumed')
            check('no page errors',not r['errors'])
            check('no HTTP requests',not r['httpRequests'])
            r['status']='PASS_SCOPED'
        except Exception as e:
            r['status']='FAIL_OR_BLOCKED'
            r['failure']=str(e)
        finally:
            r['automatedSeconds']=round(time.monotonic()-t,3) if t is not None else None
            ctx.close()
    b.close()
a.report.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps([{k:v for k,v in s.items() if k!='views'} for s in report['scenarios']],ensure_ascii=False))
raise SystemExit(0 if all(s['status']=='PASS_SCOPED' for s in report['scenarios']) else 1)
