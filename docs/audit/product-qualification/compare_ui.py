"""Matched native Q3 presentation repair. No strategic score claim."""
import json,sys
from pathlib import Path
before,after=[json.loads(Path(p).read_text()) for p in sys.argv[1:3]]
assert before['artifactSha256']=='b64c30a435af20f850189abbe3970085cd6d69ba7c76ad5c9e8fe40849612161'
assert after['artifactSha256']=='9fc8d7570b14cc01e29df1d472498e27a4697c4eb0d2d515e5957b9437f4b3a0'
assert len(before['scenarios'])==len(after['scenarios'])==4
results=[]
def lines(s):return [x.strip() for x in s.splitlines() if x.strip()]
for a,b in zip(before['scenarios'],after['scenarios']):
    assert a['name']==b['name'] and a['viewport']==b['viewport']
    assert a['origin']==b['origin']=='file' and a['status']==b['status']=='PASS_SCOPED'
    assert a['actions']==b['actions'] and a['checks']==b['checks']
    assert not (a['errors'] or b['errors'] or a['httpRequests'] or b['httpRequests'])
    assert a['views'].keys()==b['views'].keys()
    for k,x in a['views'].items():
        y=b['views'][k]
        if k!='play':
            assert x['text']==y['text'],(a['name'],k)
            continue
        assert x['decision']==y['decision'],a['name']
        q=x['decision']; mission=q['mission']
        if q['win']=='Chưa đủ pick đồng minh để xác định win condition toàn đội. '+mission:
            expected=x['paragraphs'].copy()
            assert expected[0]==q['win'] and expected[1]==mission,(a['name'],expected[:2])
            expected.pop(1)
            assert expected==y['paragraphs'],a['name']
            expected=lines(x['text']);expected.remove(mission)
            assert expected==lines(y['text']),a['name']
            assert y['height']<=x['height']
            results.append({'scenario':a['name'],'repair':'exact repeated paragraph removed','heightBefore':x['height'],'heightAfter':y['height'],'wordsBefore':x['words'],'wordsAfter':y['words']})
        else:
            assert x['paragraphs']==y['paragraphs'] and x['text']==y['text'],a['name']
            results.append({'scenario':a['name'],'repair':'distinct win/mission preserved','heightBefore':x['height'],'heightAfter':y['height']})
assert any(x['scenario']=='quick_partial' and x['repair']=='exact repeated paragraph removed' for x in results)
assert any(x['scenario']=='guided_full' and x['repair']=='distinct win/mission preserved' for x in results)
report={'baseline':before['artifactSha256'],'candidate':after['artifactSha256'],'results':results,'scope':'native matched UI and exact copy briefing; no human timing or strategic efficacy'}
Path(sys.argv[3]).write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(report,ensure_ascii=False))
