import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalog, parseCSV, ingest, diffSnapshots, compareCohorts, planSplit, powerApprox, existingMeta, verifySnapshot } from '../research/acquire.mjs';

const read=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
const resolve=catalog(read('app/data/champions.json'),read('app/data/heroes.json'),{'易大师':'Master Yi'});
const meta={source:'fixture',origin:'fixture-origin',sourceUrl:null,classification:'synthetic',permission:'synthetic',
  permissionEvidence:'Generated only for tests',game:'wild-rift',patch:'v7.3i',region:'China',rank:'Master+',queue:'ranked',
  unit:'game',windowStart:'2026-12-01',windowEnd:'2026-12-02',retrievedAt:'2026-12-02',population:'synthetic test'};
const matchup={kind:'matchup',champion:'Master Yi',role:'jungle',other:'Rammus',otherRole:'jungle',games:100,wins:40,winRate:0.4};
const rev={...matchup,champion:'Rammus',other:'易大师',wins:60,winRate:0.6};
test('catalog uses canonical, existing aliases, Tencent IDs and explicit localization',()=>{
  assert.equal(resolve('10001'),'Garen');assert.equal(resolve('EZ'),'Ezreal');assert.equal(resolve('易大师'),'Master Yi');
  assert.throws(()=>resolve('Unknown'),/Unknown champion/);
  assert.throws(()=>catalog({Ahri:{alias:['a']},Ashe:{alias:['a']}}),/Ambiguous/);
});
test('CSV quotes/BOM/CRLF and errors',()=>{
  const r=parseCSV('\uFEFFkind,champion,role,other,otherRole,games,wins,winRate\r\n"matchup","Master Yi",jungle,Rammus,jungle,100,40,0.4\r\n');
  assert.equal(r.length,1);assert.equal(ingest(meta,r,resolve).records[0].wins,40);
  assert.throws(()=>parseCSV('kind,kind\na,b'),/duplicate/);
  assert.throws(()=>parseCSV('kind,role\na'),/mismatch/);
  assert.throws(()=>parseCSV('kind\n"a'),/Unclosed/);
  assert.throws(()=>parseCSV('kind\n"a"x'),/Unexpected/);
});
test('inverse matchup complements exactly, aliases, snapshot deterministic',()=>{
  const a=ingest(meta,[matchup,rev],resolve),b=ingest(meta,[rev,matchup],resolve);
  assert.equal(a.quality.accepted,1);assert.equal(a.quality.duplicates,1);assert.equal(a.sha256,b.sha256);
  assert.equal(a.records[0].champion,'Master Yi');assert.equal(a.records[0].wins,40);
  assert.equal(a.meta.patch,'7.3i');assert.equal(a.meta.region,'cn');assert.equal(a.meta.rank,'master+');
  assert.equal(a.quality.eligibleForReview,0);
});
test('synergy mirror preserves team outcome instead of complement',()=>{
  const a={...matchup,kind:'synergy',champion:'Yasuo',role:'mid',other:'Diana',otherRole:'jungle',wins:55,winRate:0.55};
  const b={...a,champion:'Diana',role:'jungle',other:'Yasuo',otherRole:'mid'};
  const s=ingest(meta,[a,b],resolve);assert.equal(s.quality.duplicates,1);assert.equal(s.records[0].wins,55);
});
test('conflicting duplicates quarantined; invalid rows do not disappear silently',()=>{
  const c=ingest(meta,[matchup,{...rev,wins:59,winRate:0.59},{...matchup,other:'Master Yi'},{...matchup,games:20},{...matchup,unrecognized:'x'}],resolve);
  assert.equal(c.records.length,0);assert.equal(c.quality.conflictingRows,2);assert.equal(c.quality.errors.length,3);
});
test('counts optional, rounded rates do not invent wins; invalid numeric inputs rejected',()=>{
  const c=ingest(meta,[{...matchup,games:3,wins:null,winRate:0.667}],resolve);
  assert.equal(c.records[0].wins,null);assert.equal(c.quality.withExactWins,0);
  for(const row of [{...matchup,games:0},{...matchup,games:true},{...matchup,wins:41},{...matchup,winRate:1.1},{...matchup,wins:-1}])
    assert.equal(ingest(meta,[row],resolve).quality.errors.length,1);
});
test('game separation, permission and data completeness distinguish research suitability',()=>{
  const real={...meta,source:'authorized-test',sourceUrl:'https://example.org/export',permission:'licensed',permissionEvidence:'Test license',
    classification:'observed'};
  assert.equal(ingest(real,[matchup],resolve).quality.eligibleForReview,1);
  assert.equal(ingest({...real,game:'league-pc'},[matchup],resolve).quality.eligibleForReview,0);
  assert.equal(ingest({...real,permission:'reference-only'},[matchup],resolve).quality.eligibleForReview,0);
  assert.equal(ingest({...real,windowStart:null},[matchup],resolve).quality.eligibleForReview,0);
  assert.throws(()=>ingest({...real,sourceUrl:'https://example.org/?token=private'},[matchup],resolve),/credential-free/);
  assert.throws(()=>ingest({...real,windowEnd:'2026-02-30'},[matchup],resolve),/Invalid windowEnd/);
});
test('versions diff but do not sum; same origin mirrored not independent; overlap marked',()=>{
  const a=ingest(meta,[matchup],resolve),b=ingest({...meta,source:'fixture-mirror'},[matchup],resolve);
  assert.equal(compareCohorts(a,b),'same-declared-cohort');
  const c=ingest({...meta,windowEnd:'2026-12-03',retrievedAt:'2026-12-03'},[{...matchup,wins:42,winRate:0.42}],resolve);
  assert.equal(compareCohorts(a,c),'possible-overlap');assert.equal(diffSnapshots(a,c).changed,1);
  assert.throws(()=>diffSnapshots(a,ingest({...meta,game:'league-pc'},[matchup],resolve)),/scope/);
});
test('champion-wise split excludes crossing pairs and rejects label exposure',()=>{
  const out=[];
  for(const a of ['Ahri','Ashe','Diana','Fizz','Yasuo'])for(const b of ['Ahri','Ashe','Diana','Fizz','Yasuo'])
    if(a<b)out.push({kind:'matchup',champion:a,role:'mid',other:b,otherRole:'mid'});
  const p=planSplit(out,'predeclared'),q=planSplit([...out].reverse(),'predeclared');
  assert.deepEqual(p,q);
  const seen=new Map();
  for(const x of p.filter(x=>x.fold!=='crossing-excluded')){
    const [,a,,b]=JSON.parse(x.key);
    for(const c of [a,b]){if(seen.has(c))assert.equal(seen.get(c),x.fold);seen.set(c,x.fold);}
  }
  assert.throws(()=>planSplit([{...out[0],wins:20}],'predeclared'),/Unexpected/);
});
test('power calculation reports per-arm optimistic N, not number of pairs',()=>{
  assert.equal(powerApprox(0.003),436049);
  assert.equal(powerApprox(0.003,{designEffect:2}),872098);
});

test('existing published table imports without promoting rank fallbacks or invented counts',()=>{
  const primary=read('app/data/meta.json'),x=existingMeta(primary,resolve);
  assert.equal(x.records.length,Object.values(primary.lanes).reduce((a,v)=>a+Object.keys(v).length,0));
  assert.equal(x.supplementaryRowsExcluded,Object.values(primary.few??{}).reduce((a,v)=>a+Object.keys(v).length,0));
  assert.equal(x.quality.withGames,0);assert.equal(x.quality.eligibleForReview,0);
  assert.equal(verifySnapshot(x),true);
  assert.equal(verifySnapshot({...x,records:[...x.records.slice(1)]}),false);
});
