"""Compile explicitly admitted, patch-scoped capabilities into conditional pair inferences.
No live state, score weights, name-based capability inference or empirical certification.
"""
import re
from itertools import product
from pathlib import Path
def catalog_role_map(champions):
    """Mirror frozen BASE_META-first, EXTRA-second role membership and ordering."""
    source=(Path(__file__).resolve().parent/'src/core_data.js').read_text()
    raw=re.search(r'const RAW=\[([\s\S]*?)\];',source)
    extra=re.search(r'const EXTRA=\{([\s\S]*?)\};',source)
    if not raw or not extra:raise ValueError('protected catalog shape changed')
    blocks=re.findall(r'`([^`]+)`',raw.group(1))
    extra_rows=dict(re.findall(r'(\w+):`([^`]+)`',extra.group(1)))
    lanes=('Baron','Jungle','Mid','ADC','Support')
    if len(blocks)!=5 or set(extra_rows)!=set(lanes):raise ValueError('protected role shape changed')
    base=[{row.split(',')[0] for row in block.split(';')} for block in blocks]
    extras=[set(extra_rows[lane].split('|')) for lane in lanes]
    return {n:list(dict.fromkeys([i for i,v in enumerate(base) if n in v]+[i for i,v in enumerate(extras) if n in v])) for n in champions}

def compile_mechanisms(engine,claims,explicit,champions):
    def req(ok,msg):
        if not ok:raise ValueError(msg)
    def txt(v):return isinstance(v,str) and bool(v.strip())
    def key(side,a,b,relation):return (side,*sorted((a,b)),relation)
    def slug(n):return re.sub(r'[^a-z0-9]+','-',n.lower()).strip('-')
    req(set(engine)=={'schema','capabilities','templates','exclude','roles'} and engine['schema']==2,'mechanism engine schema')
    lookup={x['id']:x for x in claims}
    roles=engine['roles'];req(set(roles)==set(champions),'engine roster roles')
    req(all(isinstance(v,list) and v and len(v)==len(set(v)) and all(type(i)==int and 0<=i<5 for i in v) for v in roles.values()),'engine role format')
    req(roles==catalog_role_map(champions),'engine role ordering or membership differs from protected catalog')
    caps=engine['capabilities'];req(isinstance(caps,dict) and bool(caps),'engine capabilities')
    for name,rows in caps.items():
        req(re.fullmatch(r'[a-z_]+',name) and isinstance(rows,list) and rows,'invalid capability')
        seen=set()
        for row in rows:
            req(set(row)=={'claim','ability','detail'} and row['claim'] in lookup and txt(row['ability']) and txt(row['detail']),'invalid capability member')
            c=lookup[row['claim']]
            req(c['level']=='E3' and c['patchScope']=='7.3g' and c['champion'] not in seen,'capability requires distinct scoped E3 claim')
            seen.add(c['champion'])
    # Pair/side/relation is a lookup bucket, not proof of semantic equivalence.
    def identity(a,b,labels):
        return frozenset(((a,labels[0]),(b,labels[1])))
    occupied={key(x['side'],lookup[x['a']]['champion'],lookup[x['b']]['champion'],x['relation']):identity(x['a'],x['b'],x['labels']) for x in explicit}
    typed_kinds={
        'attack_denial':{frozenset(('attack_true_damage','attack_dodge')),frozenset(('attack_true_damage','attack_block_zone'))},
        'dash_gate':{frozenset(('dash_entry','dash_stop'))},
        'blink_exception':{frozenset(('blink','dash_stop'))},
    }
    typed={n:[] for n in roles}
    for x in claims:
        if x.get('activation',{}).get('ability') and x['level']=='E3' and x['patchScope']=='7.3g':
            typed[x['champion']].append(x)
    for row in engine['exclude']:
        req(isinstance(row,list) and len(row)==4 and row[0] in ('ally','enemy') and row[1] in roles and row[2] in roles and row[1]!=row[2] and re.fullmatch(r'[a-z_]+',row[3]),'invalid typed-pair exclusion')
        side,an,bn,relation=row
        matches=[identity(a['id'],b['id'],[a['activation']['ability'],b['activation']['ability']])
                 for a,b in product(typed[an],typed[bn])
                 if frozenset((a['activation']['kind'],b['activation']['kind'])) in typed_kinds.get(relation,set())]
        k=key(*row)
        req(side=='enemy' and len(matches)==1 and k not in occupied,'exclusion lacks exact supported typed mechanism or conflicts with existing rule')
        occupied[k]=matches[0]
    groups={'finish','delivery','access','target','control','response','durability','coordination'}
    fields={'aName','bName','aAbility','bAbility','aDetail','bDetail'}
    ids=set();template_ids=set();out=[]
    for t in engine['templates']:
        req(set(t)=={'id','a','b','side','relation','groupA','groupB','adviceA','adviceB'},'invalid template fields')
        req(re.fullmatch(r'[a-z0-9-]+',t['id']) and t['id'] not in template_ids,'invalid template id');template_ids.add(t['id'])
        req(t['a'] in caps and t['b'] in caps and t['side'] in ('ally','enemy') and re.fullmatch(r'[a-z_]+',t['relation']),'invalid template compatibility')
        req(t['groupA'] in groups and t['groupB'] in groups,'invalid synthesis group')
        for f in ('adviceA','adviceB'):
            req(txt(t[f]) and set(re.findall(r'\{(\w+)\}',t[f]))<=fields,'invalid template placeholders')
        for a,b in product(caps[t['a']],caps[t['b']]):
            an,bn=lookup[a['claim']]['champion'],lookup[b['claim']]['champion']
            k=key(t['side'],an,bn,t['relation'])
            # Explicit/earlier rules override only the same relation, not the matchup.
            if an==bn:continue
            semantic=identity(a['claim'],b['claim'],[a['ability'],b['ability']])
            if k in occupied:
                req(occupied[k]==semantic,'same relation contains distinct claim/ability identity; preserve separately before consolidation')
                continue
            if not any(t['side']=='enemy' or i!=j for i,j in product(roles[an],roles[bn])):continue
            occupied[k]=semantic
            values=dict(aName=an,bName=bn,aAbility=a['ability'],bAbility=b['ability'],aDetail=a['detail'],bDetail=b['detail'])
            ident=f"1c-mech-{t['id']}-{slug(an)}-{slug(bn)}"
            req(ident not in ids,'duplicate generated rule id');ids.add(ident)
            out.append(dict(id=ident,a=a['claim'],b=b['claim'],side=t['side'],relation=t['relation'],labels=[a['ability'],b['ability']],adviceA=t['adviceA'].format(**values),adviceB=t['adviceB'].format(**values),groupA=t['groupA'],groupB=t['groupB'],template=t['id']))
    # Scoped editorial consolidation; retain original advice and both delivery conditions.
    supplements={
    "1c-mech-sunlight-attack-leona-kog-maw": [
        " Bio-Arcane Barrage thêm sát thương phép trên đòn đánh; không suy ra phần sát thương bổ sung tiêu Sunlight riêng.",
        " Sát thương phép bổ sung gắn với đòn đánh trúng; không mặc định mỗi thành phần sát thương tiêu một dấu."
    ],
    "1c-mech-sunlight-attack-leona-varus": [
        " Phân biệt đòn đánh tích Blight và kỹ năng kích nổ Blight gây sát thương phép; không mặc định mỗi cộng dồn tiêu Sunlight riêng.",
        " Tích Blight bằng đòn đánh, kích nổ bằng kỹ năng khác khi hợp lệ; kiểm tra Sunlight còn hay không, không suy ra số lần tiêu dấu."
    ],
    "1c-mech-outside-attacks-kog-maw-xin-zhao": [
        " Sát thương phép bổ sung gắn với đòn đánh; kiểm tra vị trí nguồn, không suy ra phần phép tự vượt vùng.",
        " Xét nguồn của đòn đánh và phần sát thương phép bổ sung; không mặc định mọi thành phần đều bị chặn."
    ],
    "1c-mech-outside-attacks-varus-xin-zhao": [
        " Đòn đánh tích Blight khác kỹ năng kích nổ Blight gây sát thương phép; kiểm tra vị trí nguồn khi gây sát thương, không suy ra kích nổ vượt vùng.",
        " Phân biệt nhịp tích Blight và kích nổ bằng kỹ năng khác; kiểm tra vị trí nguồn, không mặc định vùng chặn mọi thành phần."
    ]
}
    req(set(supplements)<=ids,'conditional supplement winner missing')
    for row in out:
        if row['id'] in supplements:
            a,b=supplements[row['id']]
            row['adviceA']+=a
            row['adviceB']+=b
    return out
