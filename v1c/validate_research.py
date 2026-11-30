"""Structural validation only: source accessibility and truth require human review."""
from pathlib import Path
import json,re,datetime,sys
from urllib.parse import urlparse
from mechanism_engine import compile_mechanisms
ROOT=Path(__file__).resolve().parent

def load(root=ROOT/'research'):
    o,r,c=[json.loads((root/n).read_text()) for n in ('ontology.json','interaction_rules.json','claims.json')]
    return validate(o,r,c)

def validate(o,r,c):
    def require(ok,msg):
        if not ok: raise ValueError(msg)
    def txt(x): return isinstance(x,str) and bool(x.strip())
    def unique(xs):return len(xs)==len(set(xs))
    def strings(xs): return isinstance(xs,list) and all(txt(x) for x in xs) and unique(xs)
    for d in (o,r,c): require(d['schema']==1 and d['patch']=='7.3g','schema/patch lock')
    for k in ('champions','fields','signals'):require(strings(o[k]) and bool(o[k]),'invalid ontology '+k)
    require(len(o['champions'])==143 and len(o['fields'])==16,'roster/field contract')
    ids=[]
    for x in r['rules']:
        require(txt(x['id']) and x['id'].startswith('1c-'),'rule id');ids.append(x['id'])
        require(x['side'] in ('ally','enemy'),'rule side')
        for key in ('provider','target'):require(strings(x[key]) and bool(x[key]) and set(x[key])<=set(o['signals']),'unknown/empty predicate')
        require('anyTarget' not in x or type(x['anyTarget']) is bool,'invalid anyTarget')
        require(type(x['priority']) is int and 0<=x['priority']<=40,'fallback rule priority must stay bounded')
        require(txt(x['providerAdvice']) and txt(x['targetAdvice']),'missing conditional advice')
        require(set(x)<= {'id','side','provider','target','anyTarget','priority','providerAdvice','targetAdvice'},'unrecognized rule property (weights not allowed)')
    require(unique(ids),'duplicate rule id'); ids=[]; activated=set()
    activation_scopes={'self_cc_immunity':'self','self_spell_shield':'self','magic_shield_cc_immunity':'self_or_ally'}
    access_abilities={'Poppy':('dash_stop','nearby_enemies','Steadfast Presence'),'Rakan':('dash_entry','self','Grand Entrance'),'Ezreal':('blink','self','Arcane Shift'),'Kassadin':('blink','self','Riftwalk'),'Nocturne':('unstoppable_entry','self','Paranoia'),'Janna':('knockback_peel','nearby_enemies','Monsoon')}
    delivery_abilities={'Jax':('attack_dodge','self','Counter Strike'),'Shen':('attack_block_zone','self_or_ally',"Spirit's Refuge"),'Master Yi':('attack_true_damage','self','Wuju Style'),'Yasuo':('projectile_wall','wall','Wind Wall'),'Ashe':('traveling_projectile','enemy','Enchanted Crystal Arrow'),'Lux':('beam_spell','enemy','Final Spark')}
    survival_abilities={'Alistar':('damage_reduction','self','Unbreakable Will'),'Aatrox':('healing_amplification','self','World Ender'),'Sett':('grit_shield','self','Haymaker'),'Fizz':('untargetable_window','self','Playful / Trickster'),'Tryndamere':('death_prevention','self','Undying Rage'),'Gwen':('outside_zone_denial','self','Hallowed Mist'),'Kindred':('shared_death_zone','all_units_in_zone',"Lamb's Respite")}
    typed_abilities={**access_abilities,**delivery_abilities,**survival_abilities}
    power_abilities={'Kayle':('power_level','self','Divine Ascent'),'Nasus':('power_damage_stack','self','Siphoning Strike'),'Veigar':('power_ap_stack','self','Phenomenal Evil Power'),'Kayn':('power_form','self','The Darkin Scythe'),'Renekton':('power_resource','self','Reign of Anger'),"Kai'Sa":('power_evolution','self','Second Skin'),'Kindred':('power_mark','self','Mark of the Kindred')}
    for x in c['claims']:
        require(txt(x['id']) and re.fullmatch(r'[a-z0-9-]+',x['id']) is not None,'claim id');ids.append(x['id'])
        require(x['champion'] in o['champions'] and x['field'] in o['fields'],'unknown champion/field')
        require(x['level'] in ('E1','E2','E3','E4'),'invalid level; unknown is a missing field, not a claim')
        require(all(txt(x[k]) for k in ('statement','patchScope','origin','reviewedOn')),'missing claim provenance')
        datetime.date.fromisoformat(x['reviewedOn']); require(len(x['reviewedOn'])==10,'review date format')
        s=x['source'];u=urlparse(s['url']);require(u.scheme=='https' and bool(u.hostname) and not u.username and not u.password and txt(s['kind']) and txt(s['access']),'invalid source')
        if x['level'] in ('E3','E4'):
            require(x['patchScope']=='7.3g' and txt(x.get('reviewMethod')) and txt(x.get('reviewer')),'E3/E4 needs patch-specific review method and reviewer')
        if x['level']=='E4':
            require(type(x.get('sampleSize')) is int and x['sampleSize']>0 and txt(x.get('protocol')) and txt(x.get('limitations')),'E4 needs sample, protocol and limitations')
        require(set(x)<= {'id','champion','field','statement','level','patchScope','origin','reviewedOn','source','reviewMethod','reviewer','sampleSize','protocol','limitations','activation','decisionAdvice'},'unrecognized claim property (no automatic rank weight)')
        if 'decisionAdvice' in x:
            a=x['decisionAdvice']
            require(x['level']=='E3' and x['patchScope']=='7.3g' and 'activation' not in x and txt(x.get('limitations')),'field advice needs reviewed non-active claim and limits')
            require(isinstance(a,dict) and set(a)=={'own','ally','enemy'} and all(txt(v) for v in a.values()),'field advice needs three explicit contexts')
        if 'activation' in x:
            a=x['activation']
            require(isinstance(a,dict) and set(a) in ({'kind','scope'},{'kind','scope','ability'}),'invalid typed activation')
            require(x['level']=='E3' and x['patchScope']=='7.3g' and x['field']=='mechanics' and txt(x.get('limitations')),'activation requires reviewed patch-scoped mechanic and limits')
            if 'ability' in a:
                require((power_abilities if a['kind'].startswith('power_') else typed_abilities).get(x['champion'])==(a['kind'],a['scope'],a['ability']),'unapproved typed ability/kind/scope')
            else:
                require(a['kind'] in activation_scopes and a['scope']==activation_scopes[a['kind']],'unknown activation kind or incompatible scope')
            key=(x['champion'],'power' if a['kind'].startswith('power_') else 'interaction')
            require(key not in activated,'duplicate or conflicting active mechanic claim within family')
            activated.add(key)
    require(unique(ids),'duplicate claim id')
    # Explicit two-claim pair rules. They are conditional E2 advice, never score weights.
    lookup={x['id']:x for x in c['claims']};pair_ids=set();pair_keys=set()
    relations={'attack_denial':'enemy','retaliation':'enemy','cleanse_window':'enemy','airborne_exception':'enemy','cc_followup':'ally','magic_followup':'ally','dash_gate':'enemy','cc_immunity':'enemy','trap_followup':'ally','ball_followup':'ally','attack_support':'ally'}
    for x in r.get('reviewedPairs',[]):
        require(set(x)=={'id','a','b','side','relation','labels','adviceA','adviceB'},'invalid reviewed pair fields')
        require(txt(x['id']) and re.fullmatch(r'1c-pair-[a-z0-9-]+',x['id']) and x['id'] not in pair_ids,'invalid/duplicate pair id');pair_ids.add(x['id'])
        require(x['relation'] in relations and x['side']==relations[x['relation']],'invalid pair relation/side')
        require(x['a'] in lookup and x['b'] in lookup,'missing pair claim')
        a,b=lookup[x['a']],lookup[x['b']]
        require(a['champion']!=b['champion'] and all(z['level']=='E3' and z['patchScope']=='7.3g' for z in (a,b)),'pair requires distinct reviewed champions')
        key=(x['side'],*sorted((a['champion'],b['champion'])))
        require(key not in pair_keys,'duplicate champion pair for side');pair_keys.add(key)
        require(strings(x['labels']) and len(x['labels'])==2 and txt(x['adviceA']) and txt(x['adviceB']),'missing paired advice/ability labels')
    engine=r.get('mechanismEngine')
    generated=compile_mechanisms(engine,c['claims'],r.get('reviewedPairs',[]),o['champions']) if engine is not None else []
    context=r.get('contextRules')
    if context is not None:validate_context_rules(context,lookup)
    return {'ontology':o,'rules':r['rules'],'claims':c['claims'],'reviewedPairs':r.get('reviewedPairs',[]),'mechanismPairs':generated,**({'contextRules':context} if context is not None else {})}

def validate_context_rules(context,lookup):
    def req(ok,msg):
        if not ok:raise ValueError(msg)
    def txt(v):return isinstance(v,str) and bool(v.strip())
    def refs(v):
        return isinstance(v,list) and bool(v) and len(set(v))==len(v) and all(k in lookup and lookup[k]['level']=='E3' and lookup[k]['patchScope']=='7.3g' for k in v)
    req(set(context) in ({'schema','patch','spellSource','loadout','multi'},{'schema','patch','spellSource','loadout','multi','specialists'}) and context['schema']==1 and context['patch']=='7.3g','context schema')
    source=context['spellSource']
    req(set(source)=={'url','level','reviewedOn','scope','spells'} and source['url']=='https://wrstats.app/en/spells' and source['level']=='E3' and txt(source['scope']),'context spell source')
    datetime.date.fromisoformat(source['reviewedOn'])
    req(source['spells']==['Barrier','Exhaust','Flash','Ghost','Heal','Smite'],'reviewed spell catalog')
    frozen=json.loads(re.search(r'const FOUNDATION = (\{[^\n]+\});',(ROOT/'src/core_engine.js').read_text()).group(1))
    catalogs={'item':frozen['items'],'rune':frozen['runes'],'spell':source['spells']}
    ids=set()
    def common(row,fields,placeholders):
        req(set(row)==fields and re.fullmatch(r'1c-context-[a-z0-9-]+',row['id']) and row['id'] not in ids,'context identity or unsupported fields')
        ids.add(row['id'])
        req(txt(row['text']) and set(re.findall(r'\{(\w+)\}',row['text']))==placeholders,'context placeholders')
    for row in context['loadout']:
        common(row,{'id','type','asset','side','claims','text'},{'asset','name'})
        req(row['type'] in catalogs and row['asset'] in catalogs[row['type']] and row['side'] in ('own','ally','enemy') and refs(row['claims']),'context asset or claim')
        if row['type']=='item':req(txt(frozen['items'][row['asset']]['effect']) and frozen['items'][row['asset']]['source'] in frozen['sources'],'item reference lacks provenance')
    for row in context['multi']:
        common(row,{'id','own','ally','enemy','text'},{'own','ally','enemy'})
        req(all(refs(row[k]) for k in ('own','ally','enemy')),'multi claims')
    for row in context.get('specialists',[]):
        common(row,{'id','own','enemy','text'},{'enemy'})
        req(refs([row['own']]) and refs(row['enemy']) and all(lookup[x]['champion']!=lookup[row['own']]['champion'] for x in row['enemy']),'specialist claim scope')

if __name__=='__main__':
    d=load();print(f"Validated structure: {len(d['ontology']['champions'])} champions; {len(d['rules'])} rules; {len(d['claims'])} claims. No source truth certification.")
