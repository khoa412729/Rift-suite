from pathlib import Path
import hashlib,json,re,subprocess,tempfile,os
P=Path(__file__).resolve().parent.parent; D=P/'dev'; S=P/'source';Q=P/'qa/v11';Q.mkdir(parents=True,exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
ENGINE_MODULES=('engine_part1.js','engine_part2.js','combat_events.js','combat_inventory.js','combat_defense.js','combat_stats.js','combat_damage.js','combat_scheduler.js','combat_effects.js','combat_advanced_effects.js','combat_onhit.js','combat_resources.js','combat_champion_adapters.js','combat_execution.js','engine_part3.js','legacy_ui.js')
engine='\n'.join((D/name).read_text() for name in ENGINE_MODULES)
audit=json.loads((S/'Rift_Laboratory_v10_4_7_Item_Rune_Audit.json').read_text())
core=P/'core/Rift_Data_Pack_7_3g_v10_4_5_R2.json'
layout=S/'rune_layout_7_3g.json'
layout_data=json.loads(layout.read_text())
# Preserve the pinned historical layout. Apply only the owner-authorized, scoped provisional correction.
report=next(x for x in json.loads((P/'quality/sources.json').read_text())['external_blockers'] if x['id']=='EXT-RUNES')['owner_report']
if (report.get('rune'),report.get('tree_reported'),report.get('row'),report.get('status'),report.get('runtime_policy'))!=('Nimbus Cloak','Sorcery',3,'USER_REPORTED','PROVISIONAL_LAYOUT_OVERRIDE') or report.get('patch') not in (None,layout_data['patch']):raise ValueError('unexpected provisional rune correction')
rows=layout_data['rows'];name=report['rune'];locations=[(tree,i+1) for tree,rs in rows.items() for i,ns in enumerate(rs) if name in ns]
if locations!=[('Resolve',3)]:raise ValueError('pinned rune correction precondition changed')
rows['Resolve'][2].remove(name);rows['Sorcery'][2].append(name);rows['Sorcery'][2].sort()
layout_data['provisional']={name:{'tree':'Sorcery','row':3,'status':'USER_REPORTED','patch':report.get('patch'),'region':report.get('region')}}
layout_data['conflicts'][name]='Owner reports Sorcery row 3; pinned historical Resolve row 3 and source conflict retained for audit. Client placement and ranked legality unverified.'
layout_bytes=json.dumps(layout_data,ensure_ascii=False,separators=(',',':')).encode()
ident={'core':'R2','patch':'7.3g','coreSHA256':sha(core.read_bytes()),'engineSHA256':sha(engine.encode()),'modelSHA256':sha((D/'research_api.js').read_bytes()+ (S/'Rift_Laboratory_v10_4_7_Item_Rune_Audit.json').read_bytes()+layout.read_bytes()+layout_bytes)}
freeze='''function freezeCore(x,seen=new WeakSet()){if(x&&typeof x==='object'&&!seen.has(x)){seen.add(x);for(const v of Object.values(x))freezeCore(v,seen);Object.freeze(x);}return x;}
freezeCore(FOUNDATION);'''
common='\n'+freeze+'\nconst LAB_IDENTITY=Object.freeze('+json.dumps(ident,separators=(',',':'))+');\nconst RESEARCH_AUDIT=freezeCore('+json.dumps(audit,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+');\nconst RUNE_LAYOUT=freezeCore('+layout_bytes.decode()+');\n'+(D/'research_api.js').read_text()+'\n'
css=(D/'workspace.css').read_text(); shell=(D/'shell.html').read_text().replace('RESEARCH WORKSPACE / V10.4.7','RESEARCH WORKSPACE / V1.1').replace('<title>Rift Laboratory 10.4.7</title>','<title>Rift Laboratory v1.1</title>').replace('</head>','<style id="research-rebuild">'+css+'</style></head>')
# Compatibility harness is not the distributed primary runtime. It preserves legacy test surfaces.
compat=engine+common+(D/'workspace_compat.js').read_text()+'\n'+(D/'product.js').read_text()+'\n'+(D/'product_experience.js').read_text()+'\nrender();\n'
(Q/'legacy_compat.html').write_text(shell.replace('</body>','<script>'+compat+'</script></body>'))
# Prune historical event registrations before app code is appended. The compatibility harness is not pruned.
with tempfile.TemporaryDirectory() as t:
 t=Path(t);(t/'engine.js').write_text(engine)
 # first prune only UI wiring, with product dependency references appended for conservative reachability
 # pruner needs distinguish new UI statements: add a sentinel and preserve subsequent statements
 full=engine+'\n/* PRODUCT_BOUNDARY */\n'+common+(D/'workspace.js').read_text()+'\n'+(D/'product.js').read_text()+'\n'+(D/'product_experience.js').read_text()+'\nrender();\n'
 (t/'full.js').write_text(full)
 subprocess.run(['node',str(D/'prune_runtime.cjs'),str(t/'full.js'),str(t/'clean.js'),str(Q/'pruned_symbols.json')],check=True,env={**os.environ,'NODE_PATH':os.environ.get('NODE_PATH') or subprocess.check_output(['npm','root','-g'],text=True).strip()})
 clean=(t/'clean.js').read_text()
 subprocess.run(['node',str(D/'check_architecture.cjs'),str(t/'clean.js'),str(Q/'architecture.json'),str(D),*ENGINE_MODULES],check=True,env={**os.environ,'NODE_PATH':os.environ.get('NODE_PATH') or subprocess.check_output(['npm','root','-g'],text=True).strip()})
main=shell.replace('<button data-act="new">+ Trận mới</button><button data-act="export">Xuất save</button>','').replace('<input id="loadfile" type="file" accept=".json,application/json" hidden>','')
(P/'Rift_Laboratory_v1_1_preview.html').write_text(main.replace('</body>','<script>'+clean+'</script></body>'))
print('runtime bytes',len(clean.encode()),'core SHA256',ident['coreSHA256'])
