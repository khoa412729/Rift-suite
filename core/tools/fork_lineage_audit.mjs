#!/usr/bin/env node
// Read-only audit of pinned upstream mirrors and current fork records; no dataset export.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
export function auditLineage(s){
  const norm=n=>String(n??"").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g,"");
  const index=(rows,key)=>{const m=new Map();for(const x of rows){const k=String(key(x));const g=m.get(k)??[];g.push(x);m.set(k,g)}return m};
  const one=(m,k)=>{const g=m.get(String(k));return g?.length===1?g[0]:undefined};
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const narray=x=>Array.isArray(x)&&x.length>0&&x.every(Number.isFinite);
  const slotMap={passive:"P","1":"Q","2":"W","3":"E",ultimate:"R"};
  const oldB=index(s.oldBase.champions,x=>x.heroId),newB=index(s.newBase.champions,x=>x.heroId),oldA=index(s.oldAbilities.champions,x=>x.heroId),newA=index(s.newAbilities.champions,x=>x.heroId),roster=index(s.roster.champions,x=>x.heroId),engine=index(s.engineChampions,x=>x.cnHeroId);
  const rosterName=index(s.roster.champions,x=>norm(x.name)),packStats=index(Object.entries(s.pack.stats),x=>norm(x[0])),packAbilities=index(Object.entries(s.pack.abilities),x=>norm(x[0]));
  const knowledge=index(s.knowledge.champions,x=>norm(x.name));
  const fields=["hp","ad","armor","mr","mana","hpRegen","manaRegen","ms"];
  const make=()=>({equal:0,different:0,bothNull:0,missing:0});
  const tally=(c,a,b)=>{if(a===undefined||b===undefined){c.missing++;return}if(a===null&&b===null){c.bothNull++;return}c[same(a,b)?"equal":"different"]++};
  const origin=()=>({matchesBoth:0,oldOnly:0,newOnly:0,neither:0,bothNull:0,missing:0});
  const originTally=(c,p,a,b)=>{if([p,a,b].some(x=>x===undefined)){c.missing++;return}if(p===null&&a===null&&b===null){c.bothNull++;return}const x=same(p,a),y=same(p,b);c[x&&y?"matchesBoth":x?"oldOnly":y?"newOnly":"neither"]++};
  const statFields=Object.fromEntries(fields.map(k=>[k,make()])),packFields=Object.fromEntries(fields.map(k=>[k,origin()])),upstreamChanges=[];
  for(const [id] of newB){const a=one(oldB,id),b=one(newB,id);if(!a||!b)continue;const name=one(roster,id)?.name;const p=one(packStats,norm(name))?.[1];for(const key of fields){tally(statFields[key],a[key],b[key]);if(!same(a[key],b[key])&&upstreamChanges.length<20)upstreamChanges.push({heroId:id,field:key,old:a[key],current:b[key]});originTally(packFields[key],p?.[key],a[key],b[key])}}
  const abilityFields={cooldown:make(),cost:make()},packAbilityFields={cooldown:origin(),cost:origin()},abilityChanges=[];
  const findSlot=(row,slot)=>{const a=(row?.abilities??[]).filter(v=>slotMap[v.slot]===slot);return a.length===1?a[0]:undefined};
  const findPack=(row,slot)=>{const a=(row??[]).filter(v=>v.slot===slot);return a.length===1?a[0]:undefined};
  const engineSlot=(row,slot)=>{const q=slot.toLowerCase();const a=(row?.abilities??[]).filter(v=>String(v.id??"").match(/_([qwer])\d*(?:_|$)/)?.[1]===q);return a.length===1&&String(a[0].id).endsWith("_"+q)?a[0]:undefined};
  for(const [id] of newA){const a=one(oldA,id),b=one(newA,id);if(!a||!b)continue;const p=one(packAbilities,norm(one(roster,id)?.name))?.[1];for(const slot of ["P","Q","W","E","R"]){const x=findSlot(a,slot),y=findSlot(b,slot),z=findPack(p,slot);for(const [key,pk] of [["cooldown","cd"],["cost","cost"]]){tally(abilityFields[key],x?.[key],y?.[key]);originTally(packAbilityFields[key],z?.[pk],x?.[key],y?.[key]);if(x&&y&&!same(x[key],y[key])&&abilityChanges.length<20)abilityChanges.push({heroId:id,slot,field:key,old:x[key],current:y[key]})}}}
  const coverage={activeSlots:0,withExistingComponents:0,withoutComponents:0,uniqueEngineNumericCandidate:0,alreadyModeledOverlap:0,newCandidate:0,newWithScalingTerms:0,newZeroBase:0,byCandidateSource:{},singleComponentOverlap:0};
  for(const c of s.knowledge.champions){const id=one(rosterName,norm(c.name))?.heroId;const row=one(engine,id);for(const a of c.abilities??[]){if(!["Q","W","E","R"].includes(a.slot))continue;coverage.activeSlots++;const components=a.scaling?.components??[];const has=components.length>0;coverage[has?"withExistingComponents":"withoutComponents"]++;const v=engineSlot(row,a.slot);if(!v||!narray(v.base)||!v.damageType)continue;coverage.uniqueEngineNumericCandidate++;if(has){coverage.alreadyModeledOverlap++;if(components.length===1)coverage.singleComponentOverlap++}else{coverage.newCandidate++;if(Object.keys(v.scaling??{}).length||Object.keys(v.scalingByRank??{}).length)coverage.newWithScalingTerms++;if(v.base.every(n=>n===0))coverage.newZeroBase++;const k=v.source??"unknown";coverage.byCandidateSource[k]=(coverage.byCandidateSource[k]??0)+1}}}
  const eItems=index(s.engineItems,x=>norm(x.name)),pItems=index(Object.entries(s.pack.items),x=>norm(x[0]));
  const item={packRows:Object.keys(s.pack.items).length,engineRows:s.engineItems.length,matched:0,packOnly:0,ambiguous:0,engineOnly:0,cost:make(),statFields:Object.fromEntries(["hp","mana","ad","ap","armor","mr","haste","flatArmorPen","flatMagicPen"].map(x=>[x,make()]))};
  for(const [k,rows] of pItems){const a=one(pItems,k),b=one(eItems,k);if(!eItems.has(k)){item.packOnly+=rows.length;continue}if(!a||!b){item.ambiguous++;continue}item.matched++;tally(item.cost,a[1].gold,b.cost);for(const key of Object.keys(item.statFields))tally(item.statFields[key],a[1].stats?.[key],b.stats?.[key==="haste"?"abilityHaste":key])}
  for(const [k,rows] of eItems)if(!pItems.has(k))item.engineOnly+=rows.length;
  const patchFields={"stats.base_attack_damage":["ad",0],"stats.base_health":["hp",0],"stats.base_armor":["armor",0],"stats.base_magic_resistance":["mr",0],"stats.armor_growth":["armor",1]};
  const classify=(v,c)=>v===undefined||v===null?"unavailable":same(v,c.after)?"after":same(v,c.before)?"before":"other";
  const claims=[];for(const c of s.patchChanges.changes){if(c.patch!==s.pack.targetPatch||c.mode!=="standard_balance")continue;const ability=c.field==="cooldown.by_rank";if(!ability&&!patchFields[c.field])continue;const entity=c.entity_id.split(":")[1];const slot=ability?entity.slice(-1).toUpperCase():null;const name=norm(ability?entity.slice(0,-2):entity);const id=one(rosterName,name)?.heroId;let p,a,b,e;
    if(ability){p=findPack(one(packAbilities,name)?.[1],slot)?.cd;a=findSlot(one(oldA,id),slot)?.cooldown;b=findSlot(one(newA,id),slot)?.cooldown;e=engineSlot(one(engine,id),slot)?.cooldown}else{const [field,i]=patchFields[c.field];p=one(packStats,name)?.[1]?.[field]?.[i];a=one(oldB,id)?.[field]?.[i];b=one(newB,id)?.[field]?.[i];const q=one(engine,id)?.stats?.[field];e=i===0?q?.base:q?.perLevel}claims.push({claim:c.claim_id,pack:classify(p,c),oldMirror:classify(a,c),currentMirror:classify(b,c),engine:classify(e,c)})}
  return {lineage:{basePin:s.pack.sources.base.sha,abilityPin:s.pack.sources.abilities.sha,oldBaseIds:oldB.size,newBaseIds:newB.size,oldAbilityIds:oldA.size,newAbilityIds:newA.size,baseChanges:statFields,abilityChanges:abilityFields,upstreamExamples:upstreamChanges,abilityExamples:abilityChanges},pack:{statsRows:Object.keys(s.pack.stats).length,abilityRows:Object.keys(s.pack.abilities).length,knowledgeRows:s.knowledge.champions.length,missingKnowledge:Object.keys(s.pack.abilities).filter(name=>!knowledge.has(norm(name))),baseProvenanceComparison:packFields,abilityProvenanceComparison:packAbilityFields},formulaOpportunity:coverage,itemOpportunity:item,patchComparison:claims};
}
export function readRepos(root){
  const read=(...parts)=>JSON.parse(fs.readFileSync(path.join(root,...parts),'utf8').replace(/^\uFEFF/,''));
  const pack=read('Rift-suite','laboratory/core/Rift_Data_Pack_7_3g_v10_4_5_R2.json');
  const pinned=(key)=>JSON.parse(execFileSync('git',['-C',path.join(root,'wildrift-stats'),'cat-file','-p',pack.sources[key].sha],{encoding:'utf8',maxBuffer:16*1024*1024}));
  return {pack,knowledge:read('Rift-suite','laboratory/core/Rift_Champion_Knowledge_v10_4_5_R2.json'),patchChanges:read('Rift-suite','core/patches/reported_changes.json'),oldBase:pinned('base'),oldAbilities:pinned('abilities'),newBase:read('wildrift-stats','data/base-stats.json'),newAbilities:read('wildrift-stats','data/abilities.json'),roster:read('wildrift-stats','data/champions.json'),engineChampions:read('wildrift-data-engine','app/public/data/champions.json'),engineItems:read('wildrift-data-engine','app/public/data/items.json')};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2);
  if(args.length===2&&args[0]==='--repos') console.log(JSON.stringify(auditLineage(readRepos(args[1])),null,2));
  else if(args.length===1) console.log(JSON.stringify(auditLineage(JSON.parse(fs.readFileSync(args[0],'utf8'))),null,2));
  else {console.error('Usage: node fork_lineage_audit.mjs --repos <parent-of-local-checkouts> OR <input.json>');process.exitCode=2}
}
