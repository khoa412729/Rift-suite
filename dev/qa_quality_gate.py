"""Pure gate policy tests, no browser or fabricated production evidence."""
import copy
from quality_gate import registry,evaluate,verify_pins,validate_registry_ids,verify_archive_members
req,debt,suites,src=registry();verify_pins();checks=0
def ck(v,n):
 global checks
 assert v,n
 checks+=1
allpass={s['id']:{'status':'PASS'} for s in suites};allpass.update(build={'status':'PASS'},package={'status':'PASS'})
ck(evaluate(req,debt,src,allpass)['status']=='BLOCKED','passing QA cannot waive unresolved criteria')
x=copy.deepcopy(allpass);x['focused']['status']='FAIL';ck(evaluate(req,debt,src,x)['status']=='FAIL','test failure blocks release')
x=copy.deepcopy(allpass);del x['completion'];ck(evaluate(req,debt,src,x)['status']=='BLOCKED','missing evidence never passes')
r=[{**v,'max_status':'PASS'} for v in req];d=[{**v,'disposition':'CLOSED'} for v in debt];s={**src,'external_blockers':[]};ck(evaluate(r,d,s,allpass)['status']=='PASS','all criteria closed and tests pass');ck(evaluate(r,debt,s,allpass)['status']=='BLOCKED','open release-blocking debt');ck(evaluate(r,d,src,allpass)['status']=='BLOCKED','external blockers stay blocking');ck(evaluate(r,d,s,{})['status']=='BLOCKED','empty evidence never passes');narrow=[{**v,'suites':['focused']} for v in r];x=copy.deepcopy(allpass);x['inherited']['status']='FAIL';ck(evaluate(narrow,d,s,x)['status']=='FAIL','mandatory failure outside requirement dependencies');del x['inherited'];ck(evaluate(narrow,d,s,x)['status']=='BLOCKED','missing mandatory suite outside requirement dependencies');
for rr,dd,ss in [(req[:-1]+[{**req[-1],'id':'OTHER'}],debt,src),(req,debt+[debt[0]],src),(req,debt,{**src,'external_blockers':src['external_blockers'][:-1]}),(req,debt,{**src,'external_blockers':[dict(x,status='UNKNOWN') for x in src['external_blockers']]})]:
 try:validate_registry_ids(rr,dd,ss)
 except ValueError:ck(True,'malformed registry rejected')
 else:raise AssertionError('malformed registry accepted')
for rr,dd,ss in [(req,debt,{**src,'external_blockers':[dict(x,requirement='UX') if x['id']=='EXT-CLIENT' else x for x in src['external_blockers']]}),(req,[dict(x,blocks_release=False) if x['id']=='TD-14' else x for x in debt],src)]:
 try:validate_registry_ids(rr,dd,ss)
 except ValueError:ck(True,'release blocker scope cannot silently drift')
 else:raise AssertionError('release blocker scope drift accepted')
verify_archive_members(['a','MANIFEST.json'],{'a','MANIFEST.json'});ck(True,'exact archive membership')
for names in (['a','a','MANIFEST.json'],['a'],['a','MANIFEST.json','extra']):
 try:verify_archive_members(names,{'a','MANIFEST.json'})
 except ValueError:ck(True,'reject invalid archive membership')
 else:raise AssertionError('invalid archive accepted')
print(f'{checks} policy assertions PASS')
