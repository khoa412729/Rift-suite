import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { auditLineage,readRepos } from './fork_lineage_audit.mjs';
const fixture=()=>({
 pack:{targetPatch:'test',sources:{base:{sha:'base'},abilities:{sha:'ability'}},stats:{Alpha:{hp:[8,1],ad:[5,1]}},abilities:{Alpha:[{slot:'Q',cd:[8],cost:null}]},items:{Item:{gold:100,stats:{hp:10}}}},
 knowledge:{champions:[{name:'Alpha',abilities:[{slot:'Q',scaling:{components:[]}},{slot:'W',scaling:{components:[]}}]}]},
 patchChanges:{changes:[{claim_id:'c',entity_id:'ability:alpha-q',field:'cooldown.by_rank',patch:'test',mode:'standard_balance',before:[9],after:[8]}]},
 oldBase:{champions:[{heroId:1,hp:[7,1],ad:[5,1]}]},newBase:{champions:[{heroId:1,hp:[8,1],ad:[5,1]}]},
 oldAbilities:{champions:[{heroId:1,abilities:[{slot:'1',cooldown:[9],cost:null}]}]},newAbilities:{champions:[{heroId:1,abilities:[{slot:'1',cooldown:[9],cost:null}]}]},
 roster:{champions:[{heroId:1,name:'Alpha'}]},
 engineChampions:[{cnHeroId:1,stats:{},abilities:[{id:'alpha_q',base:[10],scaling:{ap:1},cooldown:[8],damageType:'magic',source:'test'},{id:'alpha_w',base:[2],damageType:'magic'},{id:'alpha_w_2',base:[2],damageType:'magic'}]}],
 engineItems:[{name:'Item',cost:110,stats:{hp:10}}]
});
test('distinguishes claimed historical pin, current mirror and pack overlay',()=>{
 const r=auditLineage(fixture());assert.equal(r.lineage.baseChanges.hp.different,1);
 assert.equal(r.pack.baseProvenanceComparison.hp.newOnly,1);assert.equal(r.pack.abilityProvenanceComparison.cooldown.neither,1);
 assert.deepEqual(r.patchComparison,[{claim:'c',pack:'after',oldMirror:'before',currentMirror:'before',engine:'after'}]);
});
test('counts formula candidates, excludes ambiguous multi-part slots and preserves item price mismatch',()=>{
 const r=auditLineage(fixture());assert.equal(r.formulaOpportunity.withoutComponents,2);assert.equal(r.formulaOpportunity.newCandidate,1);
 assert.equal(r.formulaOpportunity.newWithScalingTerms,1);assert.equal(r.itemOpportunity.cost.different,1);assert.equal(r.itemOpportunity.statFields.hp.equal,1);
});
test('reads historical blobs in place from a temporary local git repo',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'rift-lineage-'));const f=fixture();
 try{
  const stats=path.join(root,'wildrift-stats');fs.mkdirSync(stats,{recursive:true});execFileSync('git',['-C',stats,'init','-q']);
  const hash=(obj)=>execFileSync('git',['-C',stats,'hash-object','-w','--stdin'],{input:JSON.stringify(obj),encoding:'utf8'}).trim();
  f.pack.sources.base.sha=hash(f.oldBase);f.pack.sources.abilities.sha=hash(f.oldAbilities);
  const files=[['Rift-suite/laboratory/core/Rift_Data_Pack_7_3g_v10_4_5_R2.json',f.pack],['Rift-suite/laboratory/core/Rift_Champion_Knowledge_v10_4_5_R2.json',f.knowledge],['Rift-suite/core/patches/reported_changes.json',f.patchChanges],['wildrift-stats/data/base-stats.json',f.newBase],['wildrift-stats/data/abilities.json',f.newAbilities],['wildrift-stats/data/champions.json',f.roster],['wildrift-data-engine/app/public/data/champions.json',f.engineChampions],['wildrift-data-engine/app/public/data/items.json',f.engineItems]];
  for(const [name,v] of files){const p=path.join(root,name);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(v))}
  assert.deepEqual(readRepos(root).oldBase,f.oldBase);assert.equal(auditLineage(readRepos(root)).formulaOpportunity.newCandidate,1);
 }finally{fs.rmSync(root,{recursive:true,force:true})}
});
