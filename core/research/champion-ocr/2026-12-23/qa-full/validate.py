"""Local structural acceptance. Run from this directory; Python standard library only."""
import csv,json,re
from pathlib import Path
P=Path(__file__).resolve().parent
def csvs(g): return [r for p in sorted(P.glob(g)) for r in csv.DictReader(p.open(encoding='utf-8'))]
def data(n):return json.loads((P/n).read_text())
r=csvs('rank-effective-*.csv');s=csvs('skill-index-*.csv');c=csvs('mechanic-candidates-*.csv');links=csvs('rank-clause-crosswalk-*.csv')
checks={}
def ck(name,condition):checks[name]=bool(condition);assert condition,name
ck('rank_count',len(r)==1643)
ck('unique_rank_ids',len({x['row_id'] for x in r})==1643)
ck('physical_grid_unique',len({(x['source_ref'],x['physical_row']) for x in r})==1643)
ck('rank_sources',len({x['source_ref'] for x in r})==577)
ck('rank_values_and_labels',all(x['label_vi'].strip() and int(x['rank_count'])==len(x['rank_values'].split('|')) in (3,4,5) and all(re.fullmatch(r'[-+]?\d+(?:[.,]\d+)?%?',v) for v in x['rank_values'].split('|')) for x in r))
ck('skill_count',len(s)==727 and len({x['champion'] for x in s})==144)
ck('unique_skill_key',len({(x['champion'],x['skill']) for x in s})==727)
ck('skill_source_format',all(re.fullmatch(r'SRC-\d{4}',x['description_ref']) for x in s))
ck('skill_rank_count',sum(int(x['rank_rows']) for x in s)==1643)
ck('all_descriptions_read',all(int(x['body_lines'])>0 and x['mechanic_tags'] for x in s))
ck('rank_clauses_count',len(links)==len(r) and {x['row_id'] for x in links}=={x['row_id'] for x in r})
ck('all_clause_ids_unique',len({(x['source_ref'],x['clause_index']) for x in c})==len(c)==2389)
ck('clause_records_resolve',all(x['source_ref'] in {z['description_ref'] for z in s} for x in c))
ck('linked_clauses_resolve',all((x['description_ref'],i) in {(z['source_ref'],z['clause_index']) for z in c} for x in links for i in x['candidate_clause_indices'].split('|') if i))
ck('rank_panel_absence',len(csvs('no-rank-panel.csv'))==150)
ck('duplicate_rejections',len(csvs('additional-duplicates.csv'))==4 and not ({x['rejected_row_id'] for x in csvs('additional-duplicates.csv')}&{x['row_id'] for x in r}))
ck('patch_delta_count',len(data('publisher-deltas.json')['patch_changes'])==52)
ck('patch_comparison',data('patch-reconciliation.json')['counts']=={'matches_publisher_new':10,'no_unambiguous_rank_or_header_mapping':37,'matches_publisher_old':5})
ck('visual_mechanic_records',len(data('visual-mechanics.json')['skills'])==42)
ck('crosswalk_inherited',len(data('inherited-crosswalk.json')['champions'])==144)
ck('no_private_media_or_drive_urls',all(p.suffix in ('.csv','.json','.md','.py') and not re.search(r'(drive\.google\.com/(?:file/d/|open\?id=)|docs\.google\.com/|\.jpe?g["\s])',p.read_text(),re.I) for p in P.iterdir() if p.is_file() and p.name not in ('validate.py','validation.json')))
print(json.dumps({'status':'PASS','checks':checks,'passed':len(checks),'scope':'Structural QA only; not gameplay/CI certification.'},indent=2))
