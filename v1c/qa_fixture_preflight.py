"""Fast fixture admission check; no ranking or runtime modifications."""
from pathlib import Path
import json,re
root=Path(__file__).parent
src=(root/'src'/'core_data.js').read_text()
raw=re.search(r'const RAW=\[([\s\S]*?)\];',src).group(1)
lanes=[{row.split(',')[0] for row in value.split(';')} for value in re.findall(r'`([^`]+)`',raw)]
assert len(lanes)==5,'role catalog'
extra=re.search(r'const EXTRA=\{([\s\S]*?)\};',src).group(1)
for role,value in re.findall(r'(\w+):`([^`]+)`',extra):
    lanes[['Baron','Jungle','Mid','ADC','Support'].index(role)].update(value.split('|'))
ids=set();count=0
def role_check(role,n,label):
    assert type(role)==int and 0<=role<5 and n in lanes[role],(label,role,n,'unsupported role')
def state(c,allies,enemies,subjects):
    label=c['id']
    assert str(c['role']) not in allies,(label,'own role occupied')
    names=[]
    for team in (allies,enemies):
        for r,n in team.items():
            assert r in ('0','1','2','3','4'),(label,'invalid role key',r)
            role_check(int(r),n,label)
            names.append(n)
    assert len(names)==len(set(names)),(label,'duplicate champion')
    assert not any(n in names for n in subjects),(label,'candidate already picked')
for f in ('decision_quality_cases.json','decision_quality_holdout.json','decision_quality_debt_diagnostics.json'):
    for c in json.loads((root/'qa'/f).read_text())['cases']:
        assert c['id'] not in ids,(c['id'],'duplicate case id')
        ids.add(c['id']);count+=1
        if c['type']=='rank':
            subjects=[c['subject'],c['comparison']]
            assert len(set(subjects))==2,c['id']
            for n in subjects:role_check(c['role'],n,c['id'])
            for key in ('control','test'):state(c,c[key]['allies'],c[key]['enemies'],subjects)
        elif c['type']=='plan':
            role_check(c['role'],c['champion'],c['id'])
            state(c,c['allies'],c['enemies'],[c['champion']])
            assert c['checks'],(c['id'],'empty plan checks')
        else:raise ValueError(c['type'])
assert count>0
print(json.dumps({'cases':count,'status':'PASS','scope':'Static role catalog, slot and identity legality; browser validation still required.'}))
