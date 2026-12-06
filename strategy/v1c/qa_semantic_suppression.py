"""Check the entire frozen suppression ledger against current authored inputs."""
from itertools import product
from pathlib import Path
import json,re

def audit_suppressions(root):
    load=lambda path:json.loads((root/path).read_text())
    audit=load('qa/semantic_suppression_audit.json')
    frozen=load('qa/mechanism_engine_manifest.json')
    d=load('research/interaction_rules.json')
    claims={x['id']:x for x in load('research/claims.json')['claims']}
    e=d['mechanismEngine']
    slug=lambda n:re.sub(r'[^a-z0-9]+','-',n.lower()).strip('-')
    candidates={}
    for t in e['templates']:
        for a,b in product(e['capabilities'][t['a']],e['capabilities'][t['b']]):
            an,bn=claims[a['claim']]['champion'],claims[b['claim']]['champion']
            ident=f"1c-mech-{t['id']}-{slug(an)}-{slug(bn)}"
            assert ident not in candidates,ident
            values=dict(aName=an,bName=bn,aAbility=a['ability'],bAbility=b['ability'],aDetail=a['detail'],bDetail=b['detail'])
            candidates[ident]=dict(id=ident,a=a['claim'],b=b['claim'],side=t['side'],relation=t['relation'],labels=[a['ability'],b['ability']],details=[a['detail'],b['detail']],template=t['id'],adviceA=t['adviceA'].format(**values),adviceB=t['adviceB'].format(**values),groupA=t['groupA'],groupB=t['groupB'])
    explicit={x['id']:x for x in d['reviewedPairs']}
    accepted={x['id'] for x in frozen['expected']}
    expected_open={
        '1c-mech-sunlight-magic-leona-kog-maw','1c-mech-sunlight-magic-leona-varus',
        '1c-mech-outside-magic-kog-maw-xin-zhao','1c-mech-outside-magic-varus-xin-zhao'}
    typed={
        'attack_denial':{('attack_true_damage','attack_dodge'),('attack_true_damage','attack_block_zone')},
        'dash_gate':{('dash_entry','dash_stop')},'blink_exception':{('blink','dash_stop')}}
    counts={}; seen=set(); opened=set(); checks=[]
    assert len(audit['rows'])==len(frozen['suppressed'])==131
    for row,s in zip(audit['rows'],frozen['suppressed']):
        ident=row['id']; assert ident==s['id'] and ident not in seen and row['winnerId']==s['winner'],ident
        seen.add(ident)
        a=candidates[ident]; assert row['candidate']==a and a['labels']==s['labels'],ident
        assert a['side']==s['side'] and a['relation']==s['relation'],ident
        assert [claims[a[k]]['champion'] for k in ('a','b')]==[s['a'],s['b']],ident
        assert all(claims[a[k]]['level']=='E3' and claims[a[k]]['patchScope']=='7.3g' for k in ('a','b')),ident
        if s['winner']=='typed':
            acts=[claims[a[k]]['activation'] for k in ('a','b')]
            assert row['status']=='TYPED_OVERRIDE' and row['winner']=={'activation':acts},ident
            assert [x['ability'] for x in acts]==a['labels'] and tuple(x['kind'] for x in acts) in typed[a['relation']],ident
        else:
            b=explicit.get(s['winner']) or candidates[s['winner']]
            assert b==row['winner'] and all(a[k]==b[k] for k in ('a','b','side','relation','labels')),ident
            if s['winner'] in explicit:
                assert row['status']=='EXPLICIT_IDENTITY_MATCH',ident
            else:
                assert s['winner'] in accepted and row['status']=='CONDITIONAL_VARIANT_OPEN',ident
                opened.add(ident)
        assert row['reason'].strip(),ident
        counts[row['status']]=counts.get(row['status'],0)+1
        checks.append(ident+' suppression evidence and disposition')
    assert counts==audit['counts']=={'EXPLICIT_IDENTITY_MATCH':122,'TYPED_OVERRIDE':5,'CONDITIONAL_VARIANT_OPEN':4}
    assert opened==expected_open
    return checks

if __name__=='__main__':
    print(json.dumps({'checks':len(audit_suppressions(Path(__file__).resolve().parent)),'scope':'static identity and authored advice disposition; not source truth'},ensure_ascii=False))
