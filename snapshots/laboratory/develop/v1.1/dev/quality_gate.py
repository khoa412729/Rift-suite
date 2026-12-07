#!/usr/bin/env python3
"""Fail-closed, reproducible candidate gate. Run from any directory; no network required."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import argparse, hashlib, json, subprocess, sys, zipfile, os, shutil, datetime
P=Path(__file__).resolve().parents[1]; Q=P/'quality'; O=P/'qa/quality'; H=P/'Rift_Laboratory_v1_1_preview.html'
def load(p):return json.loads(p.read_text())
def dump(p,x):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(x,ensure_ascii=False,indent=2,sort_keys=True)+'\n')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def check(x,msg):
 if not x:raise ValueError(msg)
def validate_registry_ids(req,debt,src):
 check({r['id'] for r in req}=={'UX','SESSION','STATS','PICKERS','PRESETS','RESULTS','CONTEXT','ARCH','QA','PACKAGE'} and len(req)==10,'requirement IDs')
 check({d['id'] for d in debt}=={f'TD-{i:02}' for i in range(1,26)} and len(debt)==25,'debt IDs')
 external=src['external_blockers'];check(len(external)==4 and {x['id'] for x in external}=={'EXT-ASSETS','EXT-RUNES','EXT-NATIVE','EXT-CLIENT'},'external blocker IDs')
 check(all(x['status'] in ('BLOCKED','PASS') for x in external),'invalid external status')
 check({x['id']:x['requirement'] for x in external}=={'EXT-ASSETS':'PICKERS','EXT-RUNES':'PICKERS','EXT-NATIVE':'QA','EXT-CLIENT':'QA'},'external blocker requirement mapping')
 check(all(d['blocks_release'] for d in debt if d['id'] in ('TD-10','TD-14','TD-15','TD-25')),'required release debt flag')
 check(all(type(d['blocks_release']) is bool and d['disposition'] in ('OPEN','CLOSED','CONTROLLED','RETAIN','ARCHIVED') for d in debt),'invalid debt disposition')
def registry():
 req=load(Q/'requirements.json')['requirements'];debt=load(Q/'debt.json')['items'];suites=load(Q/'regression.json')['suites'];src=load(Q/'sources.json')
 validate_registry_ids(req,debt,src);ids=[s['id'] for s in suites]; check(len(ids)==len(set(ids)), 'duplicate suite IDs');check(set(ids)=={'focused','consolidation','completion','manual_stress','finalization','inherited'},'missing mandatory suite');check(len(req)==10 and len({r['id'] for r in req})==10,'requirement IDs');check({d['id'] for d in debt}=={f'TD-{i:02}' for i in range(1,26)},'debt IDs');check(all(set(r['suites'])<=set(ids+['build','package']) and r['suites'] for r in req+debt),'unregistered evidence dependency');check(all(r['max_status'] in ('PASS','PARTIAL','BLOCKED') for r in req),'invalid status cap');check(all(s['requirement'] in {r['id'] for r in req} for s in src['external_blockers']),'unregistered external blocker');return req,debt,suites,src
def verify_pins():
 pins=load(Q/'pins.json');check(pins['core']=='R2' and pins['patch']=='7.3g','wrong identity');check(len(pins['sha256'])==6,'missing pinned inputs');actual={f:sha(P/f) for f in pins['sha256']};check(actual==pins['sha256'],'immutable input hash mismatch');return actual
def run_cmd(name,args,timeout):
 log=O/(name+'.log');start=now()
 try:
  with log.open('w') as f:r=subprocess.run(args,cwd=P,stdout=f,stderr=subprocess.STDOUT,timeout=timeout,check=False);code=r.returncode
 except subprocess.TimeoutExpired:code=124
 except OSError as e:log.write_text(str(e));code=127
 return {'status':'PASS' if code==0 else 'FAIL','exit_code':code,'start':start,'end':now(),'log':str(log.relative_to(P)),'log_sha256':sha(log)}
def coverage():
 d=load(P/'qa/regression/R9_Coverage_Audit.json');a=load(P/'source/Rift_Laboratory_v10_4_7_Item_Rune_Audit.json');core=load(P/'core/Rift_Data_Pack_7_3g_v10_4_5_R2.json');
 from collections import Counter
 cats={k:dict(Counter(x['status'] for x in a[k])) for k in ['items','runes']};check(all(len(a[k])==len(core[k]) and {x['name'] for x in a[k]}==set(core[k]) for k in ['items','runes']),'audit catalog mismatch');check(len(d['details'])==d['roster']==len(set(x['name'] for x in d['details'])),'roster grain mismatch');check(d['actionVariants']==sum(len(x['actions']) for x in d['details']),'action coverage count mismatch');check(d['structuredChampions']==sum(bool(x['actions']) for x in d['details']),'champion coverage count mismatch');check(d['coreOrLocalSlots']==sum(len(set(x['coreSlots']+x['localSlots'])) for x in d['details']),'formula coverage count mismatch');return {'schema':1,'patch':'7.3g','grain':'catalog/partial model, not client validation','coverage_evidence':'qa/regression/R9_Coverage_Audit.json','roster':d,'item_rune_status_counts':cats,'item_rune_records':{k:a[k] for k in ['items','runes']},'full_rotation_certified':0,'client_calibrated':False}
def evaluate(req,debt,src,results):
 def dependency_status(ids):
  s=[results.get(i,{}).get('status','NOT RUN') for i in ids];return 'FAIL' if 'FAIL' in s else 'NOT RUN' if any(x!='PASS' for x in s) else 'PASS'
 gates=[]
 for r in req:
  state=dependency_status(r['suites']);gates.append({**r,'status':r['max_status'] if state=='PASS' else state})
 open_debt=[d['id'] for d in debt if d['blocks_release'] and d['disposition']=='OPEN'];external=[x['id'] for x in src['external_blockers'] if x['status']!='PASS'];mandatory=dependency_status(['build','focused','consolidation','completion','manual_stress','finalization','inherited','package']);status='FAIL' if mandatory=='FAIL' or any(x['status']=='FAIL' for x in gates) else 'BLOCKED' if mandatory!='PASS' or any(x['status']!='PASS' for x in gates) or open_debt or external else 'PASS';return {'status':status,'gates':gates,'blocking_debt':open_debt,'external_blockers':external,'debt_evidence':[dict(d,evidence_status=dependency_status(d['suites'])) for d in debt]}
def include(p):
 r=p.relative_to(P);return p.is_file() and not any(x in ('__pycache__','.git') for x in r.parts) and r.as_posix() not in ('MANIFEST.json','qa/v11/legacy_compat.html') and p.suffix not in ('.pyc','.zip')
def verify_control_logs(root,results):
 for name,r in results.items():
  check(r.get('status')=='PASS','control run failed '+name)
  f=root/r['log'];check(f.is_file() and sha(f)==r.get('log_sha256'),'control log changed '+name)
def verify_suite_artifacts(root,results,suite_ids,runtime_hash):
 for name in suite_ids:
  r=results.get(name,{})
  if r.get('status')!='PASS':continue
  check(r.get('runtime_sha256')==runtime_hash,'suite runtime mismatch '+name)
  for key in ('log','evidence'):
   f=root/r[key];check(f.is_file() and sha(f)==r.get(key+'_sha256'),'suite artifact changed '+name+' '+key)
def verify_archive_members(names,expected):
 check(len(names)==len(set(names)),'duplicate archive member');check(set(names)==set(expected),'zip file set mismatch')
def package(path,status):
 files={f.relative_to(P).as_posix():{'sha256':sha(f),'bytes':f.stat().st_size} for f in sorted(P.rglob('*')) if include(f)};dump(P/'MANIFEST.json',{'schema':1,'checkpoint':'v1.1 Finalization Candidate','release_status':status,'files':files})
 with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
  for name in sorted([*files,'MANIFEST.json']):
   i=zipfile.ZipInfo(name,(2026,11,30,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;i.external_attr=0o644<<16;z.writestr(i,(P/name).read_bytes(),compresslevel=9)
 with zipfile.ZipFile(path) as z:
  check(z.testzip() is None,'CRC failure');verify_archive_members(z.namelist(),set(files)|{'MANIFEST.json'});check(all(hashlib.sha256(z.read(n)).hexdigest()==v['sha256'] and len(z.read(n))==v['bytes'] for n,v in files.items()),'zip SHA mismatch');check(z.read(H.name)==H.read_bytes(),'standalone mismatch');return len(files)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--out',type=Path,default=P.parent/'Rift_Laboratory_v1_1_finalization.zip');ap.add_argument('--allow-blocked',action='store_true',help='return zero for a verified but blocked candidate, never for failed tests');args=ap.parse_args();O.mkdir(parents=True,exist_ok=True);report=O/'release_gate.json';report.unlink(missing_ok=True);args.out.unlink(missing_ok=True);results={}
 try:
  req,debt,suites,src=registry();pins=verify_pins();policy=run_cmd('policy',[sys.executable,str(P/'dev/qa_quality_gate.py')],30);check(policy['status']=='PASS','release policy regression');input_hashes={f.relative_to(P).as_posix():sha(f) for root in (P/'dev',P/'quality') for f in root.rglob('*') if f.is_file() and f.suffix in ('.js','.cjs','.py','.html','.css','.json') and f.name!='coverage.json'}
  # Fail closed: unlink each expected output before running; inherited sub-status also regenerated.
  for s in suites:(P/s['evidence']).unlink(missing_ok=True)
  (P/'qa/regression/status.json').unlink(missing_ok=True);(P/'qa/regression/R9_Coverage_Audit.json').unlink(missing_ok=True)
  results['build']=run_cmd('build',[sys.executable,str(P/'dev/build.py')],120);check(results['build']['status']=='PASS','build failed');digest=sha(H);re=run_cmd('rebuild',[sys.executable,str(P/'dev/build.py')],120);check(re['status']=='PASS' and sha(H)==digest,'nonreproducible build');results['build']['runtime_sha256']=digest;results['build']['reproducible']=True
  def test(s):
   n=s['id'];r=run_cmd(n,[sys.executable,str(P/'dev'/s['script'])],s['timeout_seconds']);ep=P/s['evidence']
   try:
    check(r['status']=='PASS' and ep.exists(),'test failure or missing fresh evidence');e=load(ep)
    if s['verify_runtime_hash']:check(e['status']=='PASS' and e['html_sha256']==digest,'wrong runtime evidence or non-PASS')
    else:
     child=load(P/'qa/regression/status.json');check(len(e)==6 and all(v==0 for v in e.values()) and len(child)==13 and all(v==0 for v in child.values()),'inherited suite count/failure');r['inherited_scripts']=18
    r['evidence']=s['evidence'];r['evidence_sha256']=sha(ep);r['runtime_sha256']=digest
   except Exception as ex:r.update(status='FAIL',error=str(ex))
   print(n,r['status'],flush=True);return n,r
  with ThreadPoolExecutor(max_workers=2) as ex:results.update(dict(ex.map(test,suites)))
  check(sha(H)==digest and verify_pins()==pins,'runtime/pins changed during QA');check(all(sha(P/f)==v for f,v in input_hashes.items()),'source changed during QA')
  verify_control_logs(P,{'policy':policy,'build':results['build'],'rebuild':re})
  verify_suite_artifacts(P,results,[s['id'] for s in suites],digest)
  if results['inherited']['status']=='PASS':dump(Q/'coverage.json',coverage())
  # Packaging is tested independently on a provisional archive before asserting PASS. Gate and final package are rebuilt afterward.
  results['package']={'status':'NOT RUN'};base={'schema':1,'runtime_sha256':digest,'inputs':input_hashes,'pinned_inputs':pins,'suites':results,'policy_test':policy,'rebuild_test':re,'generated_utc':now()};dump(report,{**base,**evaluate(req,debt,src,results)})
  tmp=args.out.with_suffix('.provisional.zip');n=package(tmp,'PROVISIONAL');tmp.unlink();results['package']={'status':'PASS','provisional_manifest_entries':n,'checks':['CRC','SHA-256','standalone equality']};decision=evaluate(req,debt,src,results);dump(report,{**base,**decision});n=package(args.out,decision['status']);print('RELEASE',decision['status'],'manifest',n,'runtime',digest,flush=True);return 0 if decision['status']=='PASS' or (args.allow_blocked and decision['status']=='BLOCKED') else 2 if decision['status']=='BLOCKED' else 1
 except Exception as e:
  dump(report,{'status':'FAIL','error':str(e),'suites':results,'generated_utc':now()});print('FAIL',e,file=sys.stderr);return 1
if __name__=='__main__':sys.exit(main())
