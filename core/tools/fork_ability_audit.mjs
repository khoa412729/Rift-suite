#!/usr/bin/env node
// Reference-only comparison of existing fork snapshots. No network, canonical changes or asset export.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
export function auditDepth(s) {
  const group=(rows,key)=>{const out=new Map();for(const row of rows){const id=String(row[key]??"");if(!id)throw Error(`missing ${key}`);const g=out.get(id)??[];g.push(row);out.set(id,g)}return out};
  const countBy=(rows,key)=>Object.fromEntries([...rows.reduce((m,r)=>{const k=String(r[key]??"unknown");m.set(k,(m.get(k)??0)+1);return m},new Map())].sort());
  const nums=x=>Array.isArray(x)&&x.length>0&&x.every(Number.isFinite);
  const slots={"1":"q","2":"w","3":"e","ultimate":"r"};
  const stats=group(s.statsAbilities.champions,"heroId"), roster=group(s.statsRoster.champions,"heroId");
  const compare=(resolve, label)=>{const out={label,matchedChampions:0,unmatchedChampions:0,ambiguousChampions:0,comparedSlots:0,missingReference:0,missingCandidate:0,ambiguousCandidate:0,variantOnly:0,candidateWithoutNumbers:0,exact:0,shapeDifferent:0,valueDifferent:0,floorPattern:0,examples:[]};
    for(const [id,arr] of stats){const row=resolve(id);if(arr.length!==1||row?.length>1){out.ambiguousChampions++;continue}if(!row?.length){out.unmatchedChampions++;continue}out.matchedChampions++;
      for(const a of arr[0].abilities??[]){const slot=slots[a.slot];if(!slot)continue;out.comparedSlots++;if(!nums(a.cooldown)){out.missingReference++;continue}const cs=row[0].get(slot)??[];
        if(!cs.length){out.missingCandidate++;continue}if(cs.length!==1){out.ambiguousCandidate++;continue}const c=cs[0];
        if(c.variant){out.variantOnly++;continue}if(!nums(c.cd)){out.candidateWithoutNumbers++;continue}
        const kind=a.cooldown.length!==c.cd.length?"shapeDifferent":a.cooldown.every((n,i)=>Math.abs(n-c.cd[i])<1e-8)?"exact":"valueDifferent";out[kind]++;
        if(kind==="valueDifferent"&&a.cooldown.every((n,i)=>n===Math.floor(c.cd[i])))out.floorPattern++;
        if(kind==="valueDifferent"&&out.examples.length<8)out.examples.push({heroId:id,slot,stats:a.cooldown,candidate:c.cd,source:c.source??null});
      }
    }return out};
  const engineGroups=rows=>{const byId=group(rows,"cnHeroId");return id=>byId.get(id)?.map(c=>{const m=new Map();for(const a of c.abilities??[]){const match=String(a.id??"").match(/_([qwer])\d*(?:_|$)/);if(!match)continue;const slot=match[1],arr=m.get(slot)??[];arr.push({cd:a.cooldown,source:a.source,variant:!String(a.id).endsWith("_"+slot)});m.set(slot,arr)}return m})};
  const forge=group(s.forge,"id");
  const forgeResolve=id=>{const r=roster.get(id);if(r?.length!==1)return undefined;return forge.get(String(r[0].slug))?.map(c=>{const m=new Map();for(const a of [...Object.values(c.abilities??{}),...(c.extraAbilities??[])]){const arr=m.get(a.slot)??[];arr.push({cd:a.cooldown,source:c.source?.observedPatch,variant:!!a.form});m.set(a.slot,arr)}return m})};
  const abilitySet=s.forge.flatMap(c=>[...Object.values(c.abilities??{}),...(c.extraAbilities??[])]);
  const eng=(c,items,runes)=>({championRows:c.length,heroIds:group(c,"cnHeroId").size,abilityRows:c.flatMap(x=>x.abilities??[]).length,abilitySources:countBy(c.flatMap(x=>x.abilities??[]),"source"),items:items.length,itemTiers:countBy(items,"tier"),runes:runes.length});
  const matchups=Object.values(s.matchups.roles??{}).flatMap(role=>Object.values(role));
  const activeIds=new Set(s.activeItems.map(x=>x.id)),legacyIds=new Set(s.legacyItems.map(x=>x.id));
  const sampleStats=s.snapshots.map(x=>{const lanes=Object.values(x.brackets??{}).flatMap(b=>Object.values(b));return {date:x.date,brackets:Object.keys(x.brackets??{}),laneRows:lanes.reduce((n,a)=>n+a.length,0),uniqueHeroIds:new Set(lanes.flat().map(r=>r.heroId)).size,legendaryRows:Object.values(x.brackets?.legendary??{}).reduce((n,r)=>n+r.length,0)}});
  return {forge:{champions:s.forge.length,abilities:abilitySet.length,confidence:countBy(abilitySet,"confidence"),parseWarnings:s.forge.reduce((n,c)=>n+(c.parseWarnings??[]).length,0),gaps:s.forge.reduce((n,c)=>n+(c.gaps??[]).length,0),officialDeltas:s.forgePatch.changes.length,deltaFields:countBy(s.forgePatch.changes,"field"),baselineStatus:s.forgeBaseline._meta.status_counts,validatorErrors:s.forgeValidation.errorCount,validatorWarnings:s.forgeValidation.warningCount},engine:{overridePatch:s.activeOverrides.patch,active:eng(s.active,s.activeItems,s.activeRunes),legacy:eng(s.legacy,s.legacyItems,s.legacyRunes),activeOnlyItems:[...activeIds].filter(x=>!legacyIds.has(x)).length,legacyOnlyItems:[...legacyIds].filter(x=>!activeIds.has(x)).length,matchup:{patch:s.matchups.patch,roleProfiles:matchups.length,hardCounterRows:matchups.reduce((n,x)=>n+(x.hardCounters??[]).length,0),declaredTotal:s.matchups.totalMatchupEntries}},stats:{cooldownScalars:s.statsAbilities.champions.flatMap(c=>c.abilities??[]).flatMap(a=>a.cooldown??[]).filter(Number.isFinite).length,fractionalCooldownScalars:s.statsAbilities.champions.flatMap(c=>c.abilities??[]).flatMap(a=>a.cooldown??[]).filter(n=>Number.isFinite(n)&&!Number.isInteger(n)).length,snapshotFiles:s.snapshotPaths.length,first:s.snapshotPaths.slice().sort()[0],last:s.snapshotPaths.slice().sort().at(-1),samples:sampleStats},cooldowns:[compare(engineGroups(s.active),"Data Engine active"),compare(engineGroups(s.legacy),"Data Engine legacy"),compare(forgeResolve,"Forge 7.2c historical; different patch")]};
}
export const sourceFiles = {
  "statsAbilities": [
    "wildrift-stats",
    "data/abilities.json"
  ],
  "statsRoster": [
    "wildrift-stats",
    "data/champions.json"
  ],
  "forge": [
    "wild-rift-forge",
    "data/normalized/champions.json"
  ],
  "forgePatch": [
    "wild-rift-forge",
    "data/patches/7.2c.json"
  ],
  "forgeBaseline": [
    "wild-rift-forge",
    "data/raw/champions/7.2c/champion-baseline.json"
  ],
  "forgeValidation": [
    "wild-rift-forge",
    "data/reports/champion-data-validation.json"
  ],
  "active": [
    "wildrift-data-engine",
    "app/public/data/champions.json"
  ],
  "activeItems": [
    "wildrift-data-engine",
    "app/public/data/items.json"
  ],
  "activeRunes": [
    "wildrift-data-engine",
    "app/public/data/runes.json"
  ],
  "activeOverrides": [
    "wildrift-data-engine",
    "app/public/data/overrides.json"
  ],
  "legacy": [
    "wildrift-data-engine",
    "legacy/pipeline/generated/champions_full.json"
  ],
  "legacyItems": [
    "wildrift-data-engine",
    "legacy/pipeline/generated/items_full.json"
  ],
  "legacyRunes": [
    "wildrift-data-engine",
    "legacy/pipeline/generated/runes_full.json"
  ],
  "matchups": [
    "wildrift-data-engine",
    "app/public/data/matchups_wr.json"
  ]
};
export function readRepos(root){
  const read=(parts)=>JSON.parse(fs.readFileSync(path.join(root,...parts),'utf8').replace(/^\uFEFF/,''));
  const input=Object.fromEntries(Object.entries(sourceFiles).map(([key,parts])=>[key,read(parts)]));
  const dir=path.join(root,'wildrift-stats','data','snapshots');
  const files=fs.readdirSync(dir).filter(name=>/^\d{4}-\d{2}-\d{2}\.json$/.test(name)).sort();
  const selected=[files[0],files[Math.floor(files.length/2)],files.at(-1)].filter(Boolean);
  input.snapshotPaths=files.map(name=>'data/snapshots/'+name);
  input.snapshots=[...new Set(selected)].map(name=>read(['wildrift-stats','data','snapshots',name]));
  return input;
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const args=process.argv.slice(2);
  if(args.length===2&&args[0]==='--repos') console.log(JSON.stringify(auditDepth(readRepos(args[1])),null,2));
  else if(args.length===1) console.log(JSON.stringify(auditDepth(JSON.parse(fs.readFileSync(args[0],'utf8'))),null,2));
  else {console.error('Usage: node fork_ability_audit.mjs --repos <directory-containing-forks> OR <input.json>');process.exitCode=2}
}
