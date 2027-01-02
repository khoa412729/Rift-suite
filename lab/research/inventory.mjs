// Report existing counts and hashes only; no network, data modifications or new claims.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const load = path => {
  const raw=readFileSync(new URL('../../'+path,import.meta.url));
  return {path,sha256:createHash('sha256').update(raw).digest('hex'),data:JSON.parse(raw)};
};
const n=value=>Object.keys(value).length;
const pairs=(rows,a,b)=>new Set(rows.map(r=>JSON.stringify([r[a],r[b]].sort()))).size;
const paths=['core/champions.json','core/items.json','core/runes.json','core/spells.json','core/shop.json','core/map.json','core/levels.json','core/ranks.json','core/words.json','core/itemSources.json','app/data/abilities.json','app/data/champions.json','app/data/builds.json','app/data/meta.json','app/data/counters.json','app/data/synergies.json','app/data/duels.json','app/data/heroes.json','app/data/rhythm.json','app/data/pools.json','app/data/patches.json','app/data/items.json','app/data/parts.json','app/data/runes.json','app/data/spells.json','app/data/map.json'];
const files=paths.map(load), get=p=>files.find(f=>f.path===p).data;
const meta=get('app/data/meta.json'),counters=get('app/data/counters.json'),synergies=get('app/data/synergies.json'),builds=get('app/data/builds.json');
console.log(JSON.stringify({
  files:files.map(({path,sha256,data})=>({path,sha256,topLevelCount:n(data)})),
  coreChampions:n(get('core/champions.json')),
  meta:{date:meta.date,source:meta.source,tier:meta.tier,rowsByRole:Object.fromEntries(Object.entries(meta.lanes).map(([k,v])=>[k,n(v)])),
    supplementaryRows:Object.values(meta.few).reduce((a,r)=>a+n(r),0),hasGameCounts:false},
  counters:{rows:counters.length,undirectedPairs:pairs(counters,'by','vs'),champions:new Set(counters.flatMap(r=>[r.by,r.vs])).size,kind:'editorial'},
  synergies:{rows:synergies.length,undirectedPairs:pairs(synergies,'a','b'),champions:new Set(synergies.flatMap(r=>[r.a,r.b])).size,kind:'editorial'},
  builds:{championRoles:Object.values(builds).reduce((a,r)=>a+n(r),0),kind:'editorial'},
  matchRecords:'No raw match records in these data tables; no game-count pair dataset'
},null,2));
