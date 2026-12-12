"""One bounded actual-UI baseline; not human or semantic acceptance."""
import argparse, hashlib, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument('html',type=Path)
p.add_argument('report',type=Path)
p.add_argument('--allow-analytical-fallback',action='store_true')
args=p.parse_args()
raw=args.html.read_bytes()
picks=[('B1','Garen'),('R1','Jax'),('B2','Master Yi'),('R2','Rammus'),('B3','Ahri'),('R3','Galio'),('B4','Jinx'),('R4','Ashe'),('B5','Lulu'),('R5','Braum')]
report={'artifactSha256':hashlib.sha256(raw).hexdigest(),'scope':'one scripted Quick scenario, not human or strategic validation','fixture':{'side':'B','role':'Jungle','picks':picks},'checks':[],'errors':[],'httpRequests':[],'actions':0}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    report['browser']=b.version
    def page():
        pg=b.new_page(viewport={'width':390,'height':844},accept_downloads=True)
        pg.set_default_timeout(5000)
        pg.on('pageerror',lambda e:report['errors'].append(str(e)))
        pg.on('request',lambda r:report['httpRequests'].append(r.url) if r.url.startswith(('http://','https://')) else None)
        return pg
    pg=page()
    def check(name,cond):
        report['checks'].append({'name':name,'pass':bool(cond)})
        assert cond,name
    def click(s):
        pg.locator(s).click()
        report['actions']+=1
    def pick(slot,name):
        selector=f'[data-cp-open="pick:{slot}"]'
        click(selector)
        pg.get_by_role('textbox',name='Tìm tên champion').fill(name)
        report['actions']+=1
        click(f'[data-cp-value="{name}"]')
        check('pick '+slot,name in pg.locator(selector).inner_text())
    try:
        try:
            pg.goto(args.html.resolve().as_uri(),wait_until='load')
            report['origin']='file'
        except Exception as e:
            report['nativeFileError']=str(e)
            if not args.allow_analytical_fallback: raise
            pg.close()
            pg=page()
            pg.goto('about:blank')
            pg.evaluate("()=>{const m=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()}})}")
            pg.set_content(raw.decode('utf-8'))
            report['origin']='set_content_storage_shim'
        t=time.monotonic()
        pg.locator('select[data-field="mode"]').select_option('quick')
        report['actions']+=1
        check('quick board',pg.locator('[data-cp-open="pick:B2"]').is_visible())
        for slot,name in picks: pick(slot,name)
        click('button.nav[data-value="build"]')
        check('build view contains Master Yi','Master Yi' in pg.locator('body').inner_text())
        click('button.nav[data-value="play"]')
        check('game plan view contains Master Yi','Master Yi' in pg.locator('body').inner_text())
        with pg.expect_download() as d: click('button[data-act="export"]')
        save=json.loads(Path(d.value.path()).read_text())
        check('export nonempty JSON object',isinstance(save,dict) and bool(save))
        check('no JavaScript errors',not report['errors'])
        check('no HTTP requests',not report['httpRequests'])
        report['automatedSeconds']=round(time.monotonic()-t,3)
        report['status']='PASS_SCOPED' if report['origin']=='file' else 'PASS_ANALYTICAL_ONLY'
    except Exception as e:
        report['status']='FAIL_OR_BLOCKED'
        report['failure']=str(e)
    finally:
        b.close()
        args.report.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(report,ensure_ascii=False))
raise SystemExit(0 if report['status'].startswith('PASS') else 1)
