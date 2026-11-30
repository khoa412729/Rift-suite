"""Negative-control tests of the authoring validator (synthetic mutations, never shipped as claims)."""
import json,copy
from pathlib import Path
from validate_research import validate,load,ROOT
p=ROOT/'research'
o,r,c=[json.loads((p/n).read_text()) for n in ('ontology.json','interaction_rules.json','claims.json')]
checks=[]
def run(label,fn):
 a,b,d=copy.deepcopy((o,r,c));fn(a,b,d)
 try:validate(a,b,d)
 except (ValueError,KeyError,TypeError):checks.append(label);return
 raise AssertionError('invalid input accepted: '+label)
load();checks.append('actual data accepted')
run('foreign patch',lambda a,b,d:d.update(patch='7.4'))
run('duplicate champion',lambda a,b,d:a['champions'].append(a['champions'][0]))
run('unknown signal',lambda a,b,d:b['rules'][0]['provider'].append('imaginary'))
run('empty predicate',lambda a,b,d:b['rules'][0].update(provider=[]))
run('duplicate rule ID',lambda a,b,d:b['rules'].append(b['rules'][0]))
run('rank injection rejected',lambda a,b,d:b['rules'][0].update(weight=99))
run('excess fallback priority rejected',lambda a,b,d:b['rules'][0].update(priority=99))
run('unknown champion claim',lambda a,b,d:d['claims'][0].update(champion='Unknown'))
run('unknown field',lambda a,b,d:d['claims'][0].update(field='unknown'))
run('duplicate claim ID',lambda a,b,d:d['claims'].append(d['claims'][0]))
run('empty provenance',lambda a,b,d:d['claims'][0].update(origin=''))
run('unsafe URL',lambda a,b,d:d['claims'][0]['source'].update(url='javascript:alert(1)'))
run('invalid review date',lambda a,b,d:d['claims'][0].update(reviewedOn='not a date'))
run('unjustified promotion E3',lambda a,b,d:d['claims'][0].update(level='E3'))
run('E4 with missing sample/protocol',lambda a,b,d:d['claims'][0].update(level='E4',patchScope='7.3g',reviewMethod='synthetic test',reviewer='test'))
run('claim ranking injection',lambda a,b,d:d['claims'][0].update(weight=99))
run('unreviewed typed activation',lambda a,b,d:d['claims'][0].update(activation={'kind':'self_cc_immunity','scope':'self'}))
run('unknown typed activation',lambda a,b,d:d['claims'][-1]['activation'].update(kind='unverified'))
run('typed scope mismatch',lambda a,b,d:d['claims'][-1]['activation'].update(scope='global'))
run('typed conflict',lambda a,b,d:d['claims'].append({**d['claims'][-1],'id':'synthetic-conflict'}))
run('typed missing limits',lambda a,b,d:d['claims'][-1].update(limitations=''))
run('access wrong ability',lambda a,b,d:next(x for x in d['claims'] if x['id']=='review-73g-janna-access')['activation'].update(ability='Unknown'))
run('access wrong champion',lambda a,b,d:next(x for x in d['claims'] if x['id']=='review-73g-janna-access').update(champion='Garen'))
run('access ability absent',lambda a,b,d:next(x for x in d['claims'] if x['id']=='review-73g-janna-access')['activation'].pop('ability'))
run('access downgraded evidence',lambda a,b,d:next(x for x in d['claims'] if x['id']=='review-73g-janna-access').update(level='E2'))
run('delivery wrong ability',lambda a,b,d:next(x for x in d['claims'] if x['id']=='review-73g-lux-delivery')['activation'].update(ability='Light Binding'))
run('delivery wrong classification',lambda a,b,d:next(x for x in d['claims'] if x['id']=='review-73g-lux-delivery')['activation'].update(kind='traveling_projectile'))
run('delivery cross-family classification',lambda a,b,d:next(x for x in d['claims'] if x['id']=='review-73g-lux-delivery')['activation'].update(kind='blink',scope='self',ability='Arcane Shift'))
run('delivery wrong scope',lambda a,b,d:next(x for x in d['claims'] if x['id']=='review-73g-lux-delivery')['activation'].update(scope='global'))
run('survival ally-only scope rejected',lambda a,b,d:d['claims'][-1]['activation'].update(scope='self_or_ally'))
run('survival wrong ability',lambda a,b,d:d['claims'][-1]['activation'].update(ability='Mounting Dread'))
run('survival wrong classification',lambda a,b,d:d['claims'][-1]['activation'].update(kind='death_prevention',scope='self'))
run('survival downgrade rejected',lambda a,b,d:d['claims'][-1].update(level='E2'))
print(json.dumps({'checks':len(checks),'passed':checks,'scope':'structural validation only'},ensure_ascii=False,indent=2))
