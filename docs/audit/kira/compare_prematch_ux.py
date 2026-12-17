"""Compare exact runtime state/decision/export/ranking on captured UI states."""
import json, pathlib, os, hashlib
from playwright.sync_api import sync_playwright
base=pathlib.Path(os.environ['KIRA_BASELINE']).resolve()
candidate=pathlib.Path(os.environ['KIRA_CANDIDATE']).resolve()
out=pathlib.Path(os.environ['KIRA_PAIR_OUT'])
before=json.loads((out/'before/prematch_ux_baseline.json').read_text())
after=json.loads((out/'after/prematch_ux_baseline.json').read_text())
def projection(page,state):
    return page.evaluate("""x=>{S=validateState(x);reindex();rankCache.key='';const d=stratDecision108();return JSON.stringify({state:S,decision:d,brief:d?stratBrief():null,ranking:S.mode==='quick'?stratRank():turn(S.picks)?ranks():[],bans:banRank()})}""",state)
results=[]
with sync_playwright() as w:
    browser=w.chromium.launch(args=['--no-sandbox'])
    pages=[]
    for f in (base,candidate):
        p=browser.new_page(viewport={'width':390,'height':844})
        p.goto(f.as_uri(),wait_until='load')
        assert p.evaluate('location.protocol==="file:"')
        pages.append(p)
    for a,b in zip(before['runs'],after['runs']):
        assert a['mode']==b['mode'] and a['viewport']==b['viewport']
        for x,y in zip(a['states'],b['states']):
            assert x==y, ('state parity',a['mode'],x['label'])
            left=projection(pages[0],x['state']);right=projection(pages[1],y['state'])
            assert left==right, ('decision parity',a['mode'],x['label'])
            results.append({'mode':a['mode'],'viewport':a['viewport'],'label':x['label'],'projectionSha256':hashlib.sha256(left.encode()).hexdigest()})
    browser.close()
assert len(results)==36
comparisons=[]
for a,b in zip(before['runs'],after['runs']):
    aa={x['label']:x for x in a['snapshots']};bb={x['label']:x for x in b['snapshots']}
    assert aa['full_10']['actions']==bb['full_10']['actions']
    assert bb['full_10']['height']<=aa['full_10']['height'], ('draft height',a['mode'],a['viewport'])
    for label in ('build','play'):
        assert bb[label]['height']<=aa[label]['height'], ('surface height',a['mode'],a['viewport'],label)
    def heading_y(snapshot, name):
        return next(x['top'] for x in snapshot['headings'] if x['text']==name)
    assert heading_y(bb['build'],'Rune & skill')<heading_y(bb['build'],'Build đề xuất')
    if a['viewport'][0]<=700:
        assert heading_y(bb['play'],'Briefing · đọc trước trận')<heading_y(bb['play'],'Threats & cửa sổ phản công')<heading_y(bb['play'],'Kế hoạch theo giai đoạn')
    for label in ('own_pick','partial_4','full_10'):
        assert bb[label]['boardY']<aa[label]['boardY'], (a['mode'],label)
    if a['mode'].startswith('quick'):
        assert aa['full_10']['controls']['roleButtons']==5 and aa['full_10']['controls']['sideButtons']==2
        assert bb['full_10']['controls']['roleButtons']==bb['full_10']['controls']['sideButtons']==0
        assert bb['full_10']['controls']['role']==bb['full_10']['controls']['side']==1
    comparisons.append({'mode':a['mode'],'viewport':a['viewport'],'before':{k:{f:v[f] for f in ('actions','elapsedMs','height','boardY','pickerY','visibleTextChars','controls')} for k,v in aa.items()},'after':{k:{f:v[f] for f in ('actions','elapsedMs','height','boardY','pickerY','visibleTextChars','controls')} for k,v in bb.items()}})
report={'status':'SCOPED_PRESENTATION_PARITY_PASS','baselineSha256':hashlib.sha256(base.read_bytes()).hexdigest(),'candidateSha256':hashlib.sha256(candidate.read_bytes()).hexdigest(),'paritySnapshots':results,'comparisons':comparisons,'scope':'Exact state/selected decision/export/rank/ban parity at 36 recorded states; one synthetic composition, no physical-device or full release acceptance.'}
(out/'comparison.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(report,ensure_ascii=False))
