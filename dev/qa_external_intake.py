"""Prepare and validate evidence intake, never certify external facts or alter release gates."""
import argparse, json, re, hashlib, tempfile
from pathlib import Path
P=Path(__file__).resolve().parents[1]
FIELDS={
 'EXT-ASSETS':('catalog_id','source_url','rightsholder','permission_reference','redistribution_scope','asset_sha256','attribution'),
 'EXT-RUNES':('patch','region','rune','tree','row','editor_capture_sha256','saved_page_capture_sha256'),
 'EXT-NATIVE':('device_model','os_version','browser_version','runtime_sha256','workflow_capture_sha256','observed_results'),
 'EXT-CLIENT':('patch','region','fixture_id','runtime_sha256','matched_config_sha256','measurement_capture_sha256','observations'),
}
def template():return {'schema':1,'patch':'7.3g','runtime_sha256':hashlib.sha256((P/'Rift_Laboratory_v1_1_preview.html').read_bytes()).hexdigest(),'records':{k:[dict.fromkeys(fields)] for k,fields in FIELDS.items()}}
def attachment_issue(root,digest):
 if root is None:return None
 path=root/digest
 if path.is_symlink() or not path.is_file():return 'attachment absent or not a regular file'
 with path.open('rb') as f:actual=hashlib.file_digest(f,'sha256').hexdigest()
 return None if actual==digest else 'attachment hash mismatch'
def assess(data,expected,evidence_dir=None):
 if data.get('schema')!=1 or data.get('patch')!='7.3g' or data.get('runtime_sha256')!=expected:raise ValueError('wrong evidence identity')
 records=data.get('records');out={}
 if not isinstance(records,dict) or set(records)!=set(FIELDS):raise ValueError('wrong workstream set')
 for key,fields in FIELDS.items():
  rows=records[key];issues=[];negative=[];verified=0
  if not isinstance(rows,list) or not rows:raise ValueError('empty workstream '+key)
  for i,row in enumerate(rows):
   if not isinstance(row,dict) or set(row)!=set(fields):raise ValueError('wrong record fields '+key)
   for field,value in row.items():
    if value is None or value=='' or value==[]:issues.append(f'{i}:{field}: missing');continue
    if field.endswith('sha256') and (not isinstance(value,str) or not re.fullmatch('[0-9a-f]{64}',value)):issues.append(f'{i}:{field}: invalid hash')
    if field.endswith('sha256') and field!='runtime_sha256' and isinstance(value,str) and re.fullmatch('[0-9a-f]{64}',value) and evidence_dir is not None:
     problem=attachment_issue(evidence_dir,value)
     if problem:issues.append(f'{i}:{field}: {problem}')
     else:verified+=1
    if field=='runtime_sha256' and value!=expected:issues.append(f'{i}:{field}: mismatched runtime')
    if field=='patch' and value!='7.3g':issues.append(f'{i}:{field}: wrong patch')
    if field=='observations' and (not isinstance(value,list) or len(value)<3 or not all(isinstance(x,dict) and x for x in value)):issues.append(f'{i}:{field}: require >=3 recorded observations')
    if field=='row' and (type(value) is not int or value not in (1,2,3)):issues.append(f'{i}:{field}: invalid row')
    if field=='observed_results' and (not isinstance(value,dict) or not all(type(value.get(k)) is bool for k in ('local_open','reload','ab_run','export','touch','width','no_page_errors'))):issues.append(f'{i}:{field}: missing observed boolean checks')
    if field=='observed_results' and isinstance(value,dict):negative.extend(f'{i}:{k}' for k,v in value.items() if v is False)
    if field not in ('row','observations','observed_results') and not isinstance(value,str):issues.append(f'{i}:{field}: expected text')
  out[key]={'status':'INCOMPLETE' if issues else 'NEGATIVE_OBSERVATION' if negative else 'READY_FOR_HUMAN_REVIEW','issues':issues,'negative_checks':negative,'verified_attachment_refs':verified}
 return {'scope':'structure and optional attachment byte integrity only; no measurement, license, capture authenticity, or gate certification','attachment_mode':'BYTE_CHECKED' if evidence_dir is not None else 'NOT_CHECKED','workstreams':out}
def self_test():
 t=template();h=t['runtime_sha256'];assert all(x['status']=='INCOMPLETE' for x in assess(t,h)['workstreams'].values())
 t['records']['EXT-RUNES'][0].update(patch='7.3g',region='fixture',rune='Nimbus Cloak',tree='fixture',row=3,editor_capture_sha256='a'*64,saved_page_capture_sha256='b'*64)
 assert assess(t,h)['workstreams']['EXT-RUNES']['status']=='READY_FOR_HUMAN_REVIEW'
 t['records']['EXT-RUNES'][0]['row']=4;assert assess(t,h)['workstreams']['EXT-RUNES']['status']=='INCOMPLETE'
 t['records']['EXT-CLIENT'][0]['runtime_sha256']='a'*64;assert any('mismatched runtime' in x for x in assess(t,h)['workstreams']['EXT-CLIENT']['issues'])
 del t['records']['EXT-ASSETS']
 try:assess(t,h)
 except ValueError:pass
 else:raise AssertionError('missing workstream accepted')
 t=template();row=t['records']['EXT-RUNES'][0]
 with tempfile.TemporaryDirectory() as path:
  root=Path(path);payload=b'synthetic capture';digest=hashlib.sha256(payload).hexdigest();row.update(patch='7.3g',region='fixture',rune='Nimbus Cloak',tree='fixture',row=3,editor_capture_sha256=digest,saved_page_capture_sha256=digest)
  assert assess(t,h,root)['workstreams']['EXT-RUNES']['status']=='INCOMPLETE'
  (root/digest).write_bytes(payload);assert assess(t,h,root)['workstreams']['EXT-RUNES']['verified_attachment_refs']==2
  (root/digest).write_bytes(b'corrupt');assert assess(t,h,root)['workstreams']['EXT-RUNES']['status']=='INCOMPLETE'
  (root/digest).unlink();(root/'actual').write_bytes(payload);(root/digest).symlink_to(root/'actual');assert assess(t,h,root)['workstreams']['EXT-RUNES']['status']=='INCOMPLETE'
 row=t['records']['EXT-NATIVE'][0];row.update(device_model='fixture',os_version='fixture',browser_version='fixture',runtime_sha256=h,workflow_capture_sha256='a'*64,observed_results={k:k!='export' for k in ('local_open','reload','ab_run','export','touch','width','no_page_errors')})
 assert assess(t,h)['workstreams']['EXT-NATIVE']['status']=='NEGATIVE_OBSERVATION'
 print('10 intake policy assertions PASS (synthetic fixtures only)')
def main():
 ap=argparse.ArgumentParser(description=__doc__);g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--template',type=Path);g.add_argument('--input',type=Path);g.add_argument('--self-test',action='store_true');ap.add_argument('--evidence-dir',type=Path,help='directory of files named by lowercase SHA-256 digest');a=ap.parse_args();t=template()
 if a.self_test:self_test();return 0
 if a.template:a.template.write_text(json.dumps(t,indent=2)+'\n');return 0
 result=assess(json.loads(a.input.read_text()),t['runtime_sha256'],a.evidence_dir);print(json.dumps(result,indent=2));return 2 if any(x['status']!='READY_FOR_HUMAN_REVIEW' for x in result['workstreams'].values()) else 0
if __name__=='__main__':raise SystemExit(main())
