from pathlib import Path
from playwright.sync_api import sync_playwright
import json,hashlib,tempfile
root=Path(__file__).resolve().parent.parent; f=root/'Rift_Strategist_v1c_internal.html'; out=root/'v1c/qa'; passed=[]; failed=[]; errors=[]; requests=[]
def ck(v,m):
 if not v:raise AssertionError(m)
 passed.append(m)
with sync_playwright() as w, tempfile.TemporaryDirectory() as tmp:
 ctx=w.chromium.launch_persistent_context(tmp,executable_path='/usr/bin/chromium',args=['--no-sandbox'],viewport={'width':390,'height':844},accept_downloads=True); p=ctx.pages[0];p.set_default_timeout(15000);p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http://','https://')) else None);p.on('dialog',lambda d:d.accept())
 try:
  p.goto(f.as_uri(),wait_until='load');ck(p.evaluate('location.protocol==="file:"'),'file origin actual navigation');ck(p.evaluate('()=>{try{localStorage.setItem("__dqtest","1");const ok=localStorage.getItem("__dqtest")==="1";localStorage.removeItem("__dqtest");return ok}catch{return false}}'),'native localStorage read/write')
  p.evaluate('()=>{S=cp(DEFAULT);S.mode="quick";S.role=1;S.depth=0;S.picks={B2:{n:"Jarvan IV",r:1}};reindex();save();render()}');ck(p.evaluate('!!localStorage.getItem(DRAFT82)'),'native save draft');p.reload();ck(p.evaluate('!!pending82&&!progress()'),'native reload pending');p.locator('[data-act=resume82]').click();ck(p.evaluate('stratContext().n==="Jarvan IV"'),'native resume exact pick')
  p.locator('.nav[data-value="data"]').click();p.locator('summary').filter(has_text='Dữ liệu meta (CSV)').click();csv=p.evaluate('()=>["champion,lane,wr,pr,br",...S.meta.map(x=>[x.n,LANES[x.r],x.w,x.p,x.b].join(","))].join("\\n")');p.locator('#csv').fill(csv);p.locator('[data-act="metaImport"]').click();ck(p.evaluate('S.meta.length===181'),'CSV actual button valid import');before=p.evaluate('JSON.stringify(S.meta)');section=p.locator('summary').filter(has_text='Dữ liệu meta (CSV)');
  if not p.locator('#csv').is_visible():section.click()
  p.locator('#csv').fill(csv+'\n'+csv.split('\n')[1]);p.locator('[data-act="metaImport"]').click();ck(p.evaluate('JSON.stringify(S.meta)')==before,'invalid CSV preserves state')
  if not p.locator('#csv').is_visible():section.click()
  with p.expect_download() as d:p.locator('[data-act="metaExport"]').click()
  ck(p.evaluate('s=>validateMeta(s).length===181',Path(d.value.path()).read_text()),'native CSV export validates')
  p.locator('.nav[data-value="play"]').click();brief=p.evaluate('stratBrief()');
  # Actual system API may deny clipboard under file://; verify copy or download, never presume success.
  try:
   ctx.grant_permissions(['clipboard-read','clipboard-write']);p.locator('[data-strat=copy]').first.click();ck(p.evaluate('navigator.clipboard.readText()')==brief,'actual clipboard write/read')
  except Exception as exc:
   failed.append({'case':'clipboard direct','reason':str(exc)[:350]});p.evaluate('()=>{Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText(){return Promise.reject(Error("forced failure"))}}})}');
   with p.expect_download() as d:p.locator('[data-strat=copy]').first.click()
   ck(Path(d.value.path()).read_text()==brief,'clipboard rejected fallback actual TXT download')
  ck(not errors,'no page errors');ck(not requests,'offline')
 except Exception as exc:failed.append({'case':'native contract','reason':str(exc)[:700]})
 ctx.close()
result={'environment':'desktop Linux Chromium, actual file origin, mobile-sized viewport; not physical iOS/Android/Safari','sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'passed':passed,'checks':len(passed),'failed_or_blocked':failed,'pageErrors':errors,'httpRequests':requests};(out/'native_file.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(json.dumps(result,ensure_ascii=False,indent=2))
