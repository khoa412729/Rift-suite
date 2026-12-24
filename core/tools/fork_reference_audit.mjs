#!/usr/bin/env node
// Reference-only aggregate cross-source audit. Supply existing local JSON/text reports.
// It neither downloads data nor changes the source snapshots or canonical data.
import fs from "node:fs";
import { pathToFileURL } from "node:url";
export function audit(s){
  const index=(rows,key)=>{const m=new Map();for(const row of rows){const id=String(row[key]??"");if(!id)throw Error(`missing ${key}`);const group=m.get(id)??[];group.push(row);m.set(id,group)}return m};
  const stats=index(s.base.champions,"heroId"),roster=index(s.roster.champions,"heroId"),abilities=index(s.abilities.champions,"heroId"),engine=index(s.engine,"cnHeroId");
  const shared=[...stats.keys()].filter(id=>engine.has(id)), all=shared.filter(id=>stats.get(id).length===1&&engine.get(id).length===1), fields=["hp","ad","armor","mr","mana"];
  const results=Object.fromEntries(fields.map(k=>[k,{base:{equal:0,different:0,unavailable:0},growth:{equal:0,different:0,unavailable:0}}]));
  const examples=[];for(const id of all){const [a]=stats.get(id),[b]=engine.get(id);for(const k of fields){const x=a[k],y=b.stats?.[k];for(const [measure,left,right] of [["base",x?.[0],y?.base],["growth",x?.[1],y?.perLevel]]){
      const n=results[k][measure];if(!Number.isFinite(left)||!Number.isFinite(right)){n.unavailable++;continue}
      if(Math.abs(left-right)<1e-8)n.equal++;else{n.different++;if(examples.length<8)examples.push({heroId:id,field:k,measure,stats:left,engine:right})}
    }}}
  const abilityRows=s.abilities.champions.flatMap(x=>x.abilities??[]);
  const sourceCounts={};for(const c of s.engine)for(const a of c.abilities??[]){const k=a.source??"unknown";sourceCounts[k]=(sourceCounts[k]??0)+1}
  const names=new Set(s.padInventory.files.filter(x=>!x.isDirectory).map(x=>x.path));
  const lc=new Set(s.lc.split(",").map(x=>x.trim()).filter(Boolean)),packaged=new Set([...names].filter(n=>n.endsWith(".vfs")).map(n=>n.split("/").at(-1)));
  const pad=Object.fromEntries(Object.entries(s.pad).map(([k,items])=>[k,{references:items.length,found:items.filter(p=>names.has("assets/assetpack/"+p)).length}]));
  return {forge:{version:s.padInventory.version,lcReferences:lc.size,packagedVfs:[...lc].filter(x=>packaged.has(x)).length,pad},stats:{version:s.base.version,roster:roster.size,base:stats.size,abilityChampions:abilities.size,abilityEntries:abilityRows.length,withCooldown:abilityRows.filter(a=>Array.isArray(a.cooldown)&&a.cooldown.length).length,withCost:abilityRows.filter(a=>a.cost!=null).length,baseWithoutRoster:[...stats.keys()].filter(id=>!roster.has(id)).length,baseWithoutAbilities:[...stats.keys()].filter(id=>!abilities.has(id)).length},engine:{championRows:s.engine.length,uniqueHeroIds:engine.size,items:s.items.length,runes:s.runes.length,abilitySourceCounts:sourceCounts,globalOverrideChampions:Object.keys(s.global.champions).length,globalOverrideAbilities:Object.values(s.global.champions).reduce((n,c)=>n+Object.keys(c.abilities??{}).length,0)},comparison:{shared:shared.length,joinedUnambiguous:all.length,ambiguous:shared.filter(id=>!all.includes(id)).map(id=>({heroId:id,statsRows:stats.get(id).length,engineRows:engine.get(id).length})),statsOnly:[...stats.keys()].filter(id=>!engine.has(id)),engineOnly:[...engine.keys()].filter(id=>!stats.has(id)),fields:results,examples}};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const keys=["base","roster","abilities","engine","items","runes","global","lc","pad","padInventory"];
  if(process.argv.length!==keys.length+2){console.error("Usage: node fork_reference_audit.mjs <stats/base-stats.json> <stats/champions.json> <stats/abilities.json> <engine/champions_full.json> <engine/items_full.json> <engine/runes_full.json> <engine/global_verified_kits.json> <forge/LCData.txt> <forge/PADSet.json> <forge/pad1-file-list.json>");process.exitCode=2}
  else {
    const input=Object.fromEntries(keys.map((key,i)=>{const data=fs.readFileSync(process.argv[i+2],"utf8").replace(/^\uFEFF/,"");return [key,key==="lc"?data:JSON.parse(data)]}));
    console.log(JSON.stringify(audit(input),null,2));
  }
}
