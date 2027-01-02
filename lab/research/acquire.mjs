// Offline research-only importer for authorized aggregate exports. Never called from Strat.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const text = value => typeof value === 'string' ? value.trim() : '';
const fail = message => { throw new Error(message); };
const cmp = (a,b) => a < b ? -1 : a > b ? 1 : 0;
const stable = value => Array.isArray(value) ? value.map(stable) : value && typeof value === 'object'
  ? Object.fromEntries(Object.keys(value).sort().map(k => [k,stable(value[k])])) : value;
const hash = value => createHash('sha256').update(JSON.stringify(stable(value))).digest('hex');
const required = (v,k) => text(v) || fail('Missing '+k);
const day = (v,k) => {
  const s = text(v);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || !Number.isFinite(Date.parse(s)) ||
      new Date(s+'T00:00:00Z').toISOString().slice(0,10) !== s) fail('Invalid '+k);
  return s;
};
const RATE_FIELDS = ['winRate','pickRate','banRate'];
const FIELDS = ['kind','champion','role','other','otherRole','games','wins',...RATE_FIELDS];
const META = ['source','origin','sourceUrl','permission','permissionEvidence','classification','game','patch','region','rank','queue','windowStart','windowEnd','retrievedAt','population','unit'];
const keys = (object,allowed,label) => {
  if (!object || typeof object !== 'object' || Array.isArray(object)) fail('Expected '+label+' object');
  for (const k of Object.keys(object)) if (!allowed.includes(k)) fail('Unexpected '+label+' field '+k);
};
const numeric = (value, label, max, integer=false) => {
  if (value === undefined || value === null || value === '') return null;
  if ((typeof value !== 'number' && (typeof value !== 'string' || !/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value.trim()))) ||
      !Number.isFinite(Number(value))) fail('Invalid '+label);
  const n = Number(value);
  if (n < 0 || n > max || (integer && !Number.isSafeInteger(n))) fail('Invalid '+label);
  return n;
};
const canon = s => text(s).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/đ/g,'d').replace(/[^\p{L}\p{N}]/gu,'');
const ROLE = new Map(Object.entries({
  baron:'baron', top:'baron', duongbaron:'baron', '上单':'baron', '单人路':'baron', '탑':'baron',
  jungle:'jungle', jg:'jungle', rung:'jungle', dirung:'jungle', '打野':'jungle', '정글':'jungle',
  mid:'mid', middle:'mid', giua:'mid', duonggiua:'mid', '中路':'mid', '미드':'mid',
  dragon:'dragon', bot:'dragon', adc:'dragon', duo:'dragon', ad:'dragon', duongrong:'dragon', '射手':'dragon', '双人路':'dragon', '원딜':'dragon',
  support:'support', sup:'support', hotro:'support', '辅助':'support', '서포터':'support'
}));
const role = v => ROLE.get(canon(v)) || fail('Unknown role: '+text(v));
const region = v => ({'china':'cn','cn':'cn','trungquoc':'cn','中国':'cn','国服':'cn','global':'global','sea':'sea','southeastasia':'sea','dongnama':'sea','kr':'kr','korea':'kr','vn':'vn','vietnam':'vn'})[canon(v)] || text(v).toLowerCase();
const rank = v => ({diamond:'diamond',diamondplus:'diamond+',kimcuong:'diamond',kimcuongtrolen:'diamond+',master:'master',masterplus:'master+',caothu:'master',caothutrolen:'master+',challenger:'challenger',challengerplus:'challenger+',thachdau:'challenger',thachdautrolen:'challenger+',legendary:'legendary',all:'all','钻石以上':'diamond+','大师以上':'master+'})[canon(text(v).replace(/\+/g,'plus'))] || text(v).toLowerCase();
export function catalog(champions, ids={}, aliases={}) {
  const map = new Map();
  const add = (alias,name) => {
    if (!Object.hasOwn(champions,name)) fail('Unknown canonical champion '+name);
    const key=canon(alias);
    if (!key) fail('Empty champion alias');
    if (map.has(key) && map.get(key)!==name) fail('Ambiguous champion alias '+alias);
    map.set(key,name);
  };
  for (const [name,value] of Object.entries(champions)) {
    add(name,name);
    for (const a of value.alias || []) add(a,name);
  }
  for (const [id,name] of Object.entries(ids)) add(id,name);
  for (const [alias,name] of Object.entries(aliases)) add(alias,name);
  return v => map.get(canon(String(v ?? ''))) || fail('Unknown champion: '+v);
}

// RFC4180 field quoting, CRLF and UTF-8 BOM. Headers must be unique; no guessed mapping.
export function parseCSV(raw) {
  raw=raw.replace(/^\uFEFF/,'');
  const rows=[]; let line=[], field='', quoted=false, closed=false, started=false;
  const fieldDone=()=> {line.push(field);field='';closed=false;started=false;};
  const rowDone=()=>{fieldDone(); if (line.some(x=>x!=='')) rows.push(line);line=[];};
  for(let i=0;i<raw.length;i++) {
    const c=raw[i];
    if(quoted) {
      if(c==='"') {if(raw[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}
      else field+=c;
    } else if(c===',') fieldDone();
    else if(c==='\n' || c==='\r') {if(c==='\r'&&raw[i+1]==='\n')i++;rowDone();}
    else if(closed) fail('Unexpected text after CSV quote');
    else if(c==='"') {if(started)fail('Unescaped quote'); quoted=true;started=true;}
    else {field+=c;started=true;}
  }
  if(quoted)fail('Unclosed CSV quote');
  if(line.length||field||started||closed)rowDone();
  const header=rows.shift();
  if(!header || header.some(k=>!FIELDS.includes(k)) || new Set(header).size!==header.length)fail('Unknown or duplicate CSV header');
  return rows.map(r=>{if(r.length!==header.length)fail('CSV column mismatch');return Object.fromEntries(header.map((k,i)=>[k,r[i]]));});
}

function metadata(raw) {
  keys(raw,META,'metadata');
  const m=Object.fromEntries(META.map(k=>[k,text(raw[k]) || null]));
  for(const k of ['source','origin','classification','game','permission','permissionEvidence','unit'])required(m[k],k);
  if(!['wild-rift','league-pc'].includes(m.game))fail('Unknown game');
  if(!['synthetic','observed','editorial'].includes(m.classification))fail('Unknown classification');
  if(!['synthetic','authorized-local','licensed','reference-only','unknown'].includes(m.permission))fail('Unknown permission');
  if((m.classification==='synthetic') !== (m.permission==='synthetic'))fail('Synthetic marking mismatch');
  if(m.unit!=='game')fail('Only game-count aggregates supported');
  if(m.classification!=='synthetic') {
    let u;try{u=new URL(required(m.sourceUrl,'sourceUrl'));}catch{fail('Invalid source URL');}
    if(u.protocol!=='https:' || u.username || u.password || u.search || u.hash)fail('Source URL must be credential-free and omit query/fragment');
  }
  if(m.patch) {
    m.patch=m.patch.toLowerCase().replace(/^v/,'');
    if(!/^\d+\.\d+[a-z]?$/.test(m.patch))fail('Invalid patch');
  }
  if(m.region)m.region=region(m.region);
  if(m.rank)m.rank=rank(m.rank);
  if(m.queue)m.queue=m.queue.toLowerCase();
  for(const k of ['windowStart','windowEnd','retrievedAt'])if(m[k])m[k]=day(m[k],k);
  if(m.windowStart && m.windowEnd && m.windowStart>m.windowEnd)fail('Reversed date window');
  if(m.retrievedAt && m.windowEnd && m.retrievedAt<m.windowEnd)fail('Retrieved before window end');
  return m;
}
function record(raw,resolve) {
  keys(raw,FIELDS,'record');
  const kind=required(raw.kind,'kind');
  if(!['champion','matchup','synergy'].includes(kind))fail('Unknown kind');
  const a=resolve(raw.champion),r=role(raw.role);
  let b=null,s=null;
  if(kind!=='champion'){b=resolve(raw.other);s=role(raw.otherRole);if(a===b)fail('Self matchup/synergy');}
  else if(text(raw.other)||text(raw.otherRole))fail('Unexpected opponent in champion aggregate');
  const games=numeric(raw.games,'games',Number.MAX_SAFE_INTEGER,true);
  let wins=numeric(raw.wins,'wins',Number.MAX_SAFE_INTEGER,true), winRate=numeric(raw.winRate,'winRate',1);
  const pickRate=numeric(raw.pickRate,'pickRate',1), banRate=numeric(raw.banRate,'banRate',1);
  if(kind!=='champion'&&(pickRate!==null||banRate!==null))fail('Pick/ban only on champion aggregate');
  if(wins!==null && (games===null||wins>games))fail('Wins require valid game count');
  if(games===0&&(wins!==0||winRate!==null))fail('Zero-game row cannot have a rate');
  if(games>0&&wins!==null) {
    if(winRate!==null&&Math.abs(wins/games-winRate)>0.00051)fail('Win count and reported rate disagree');
    winRate=wins/games; // exact count wins; no inventing win count from rounded rates
  }
  if(winRate===null&&wins===null&&pickRate===null&&banRate===null)fail('No data');
  // A matchup is the perspective of champion. Swap complementary outcomes; synergy is undirected.
  const swap=b!==null && cmp(a,b)>0;
  if(swap&&kind==='matchup') {if(wins!==null)wins=games-wins;if(winRate!==null)winRate=wins!==null&&games>0?wins/games:Math.round((1-winRate)*1e12)/1e12;}
  return {kind,champion:swap?b:a,role:swap?s:r,other:swap?a:b,otherRole:swap?r:s,games,wins,
    winRate:winRate===null?null:Math.round(winRate*1e12)/1e12,pickRate,banRate};
}
const recordKey = r => JSON.stringify([r.kind,r.champion,r.role,r.other,r.otherRole]);
const cohortKey = m => JSON.stringify([m.game,m.origin,m.patch,m.region,m.rank,m.queue,m.windowStart,m.windowEnd,m.population,m.classification,m.unit]);
const missingFields = m => ['patch','region','rank','queue','windowStart','windowEnd','retrievedAt','population'].filter(k=>m[k]===null);
export function ingest(rawMeta, rows, resolve) {
  if(!Array.isArray(rows))fail('Rows must be an array');
  const meta=metadata(rawMeta), accepted=new Map(), conflicts=new Map(), errors=[];
  let duplicates=0;
  rows.forEach((row,i)=>{
    try{
      const r=record(row,resolve), key=recordKey(r);
      if(conflicts.has(key)){conflicts.get(key).push(r); return;}
      if(!accepted.has(key)){accepted.set(key,r);return;}
      const prior=accepted.get(key);
      if(hash(prior)===hash(r))duplicates++;
      else {accepted.delete(key);conflicts.set(key,[prior,r]);}
    }catch(e){errors.push({row:i+1,error:e.message});}
  });
  const records=[...accepted.values()].sort((a,b)=>cmp(recordKey(a),recordKey(b)));
  const contradiction=[...conflicts].sort(([a],[b])=>cmp(a,b)).map(([key,v])=>({key,variants:v.length}));
  const missing=missingFields(meta);
  const usable=meta.classification==='observed'&&meta.game==='wild-rift'&&['authorized-local','licensed'].includes(meta.permission)&&!missing.length;
  const quality={inputRows:rows.length,accepted:records.length,duplicates,conflictingRows:contradiction.reduce((s,x)=>s+x.variants,0),
    errors,contradictions:contradiction,missingMetadata:missing,withGames:records.filter(r=>r.games!==null).length,
    withExactWins:records.filter(r=>r.games>0&&r.wins!==null).length,champions:new Set(records.flatMap(r=>[r.champion,r.other]).filter(Boolean)).size,
    byKind:Object.fromEntries(['champion','matchup','synergy'].map(k=>[k,records.filter(r=>r.kind===k).length])),
    eligibleForReview:usable&&!errors.length&&!contradiction.length?records.filter(r=>r.games>0&&r.wins!==null).length:0};
  const snapshot={schema:1,meta,records};
  return {...snapshot,sha256:hash(snapshot),quality};
}
export function verifySnapshot(snapshot){
  return snapshot && snapshot.schema===1 && Array.isArray(snapshot.records) &&
    hash({schema:snapshot.schema,meta:snapshot.meta,records:snapshot.records})===snapshot.sha256;
}
export function existingMeta(meta,resolve){
  // Reuse the repo's already-published primary Tencent table, not its mixed-rank fallbacks.
  if(meta.source!=='máy chủ Trung Quốc, số liệu của Tencent'||meta.tier!=='Cao Thủ trở lên')fail('Unrecognized existing meta source');
  const rows=Object.entries(meta.lanes).flatMap(([role,champions])=>Object.entries(champions).map(([champion,values])=>{
    if(!Array.isArray(values)||values.length!==3)fail('Unexpected primary meta row');
    const fraction=(n,k)=>{const v=numeric(n,k,100);return v===null?null:v/100;};
    return {kind:'champion',champion,role,winRate:fraction(values[0],'winRate'),pickRate:fraction(values[1],'pickRate'),banRate:fraction(values[2],'banRate')};
  }));
  const batch=ingest({source:'existing-meta-'+day(meta.date,'meta.date'),origin:'tencent-cn',sourceUrl:'https://mlol.qt.qq.com/go/lgame_battle_info/hero_rank_list_v2',
    permission:'reference-only',permissionEvidence:'Existing repository primary table. No new collection license asserted.',classification:'observed',
    game:'wild-rift',patch:null,region:'cn',rank:'master+',queue:'ranked',unit:'game',windowStart:null,windowEnd:null,
    retrievedAt:null,population:null},rows,resolve);
  return {...batch,sourceSnapshotDate:meta.date,supplementaryRowsExcluded:Object.values(meta.few??{}).reduce((a,r)=>a+Object.keys(r).length,0)};
}
export function diffSnapshots(before,after){
  if(!verifySnapshot(before)||!verifySnapshot(after))fail('Invalid snapshot digest');
  // Different dates/patches may be compared, but never summed. Origin/stratum must be identical.
  const scope=m=>JSON.stringify([m.game,m.origin,m.region,m.rank,m.queue,m.population,m.classification,m.unit]);
  if(scope(before.meta)!==scope(after.meta))fail('Snapshot scope differs');
  const old=new Map(before.records.map(r=>[recordKey(r),r])),next=new Map(after.records.map(r=>[recordKey(r),r]));
  return {before:before.sha256,after:after.sha256,added:after.records.filter(r=>!old.has(recordKey(r))).length,
    removed:before.records.filter(r=>!next.has(recordKey(r))).length,
    changed:after.records.filter(r=>old.has(recordKey(r))&&hash(r)!==hash(old.get(recordKey(r)))).length};
}
// Explicitly detect repeated cohorts and overlap. Do not claim dates alone prove disjoint matches.
export function compareCohorts(a,b){
  if(a.meta.game!==b.meta.game)return 'different-game';
  if(cohortKey(a.meta)===cohortKey(b.meta))return 'same-declared-cohort';
  if(!a.meta.windowStart||!a.meta.windowEnd||!b.meta.windowStart||!b.meta.windowEnd)return 'unknown-overlap';
  if(a.meta.windowStart<=b.meta.windowEnd&&b.meta.windowStart<=a.meta.windowEnd)return 'possible-overlap';
  return 'disjoint-declared-windows-not-proven-independent';
}
// Split on champion identity, not a directed row; crossing pairs are excluded. Call BEFORE labels are opened.
// Pass only unlabeled rows to this function; it emits keys/assignments, not rates.
export function planSplit(keys,seed){
  if(!text(seed))fail('Missing preregistered seed');
  const fold=name=>{const n=parseInt(hash([seed,name]).slice(0,8),16)%10;return n<6?'development':n<8?'validation':'final';};
  const out=keys.map(r=>{keysCheck(r);const f=fold(r.champion),g=r.other?fold(r.other):f;return {key:recordKey(r),fold:f===g?f:'crossing-excluded'};});
  if(new Set(out.map(r=>r.key)).size!==out.length)fail('Duplicate split key; canonicalize first');
  return out.sort((a,b)=>cmp(a.key,b.key));
}
function keysCheck(r){keys(r,['kind','champion','role','other','otherRole'],'unlabeled key');required(r.champion,'champion');if(r.other&&cmp(r.champion,r.other)>=0)fail('Noncanonical pair key');}
// Normal approximation for two independent equal-sized groups; illustrative optimistic lower bound.
export function powerApprox(delta,{alphaZ=1.959963984540054,powerZ=0.8416212335729143,p=0.5,designEffect=1}={}){
  if(!Number.isFinite(delta)||delta<=0||delta>=1||!(p>0&&p<1)||!Number.isFinite(designEffect)||designEffect<1||!(alphaZ>0&&powerZ>0))fail('Invalid power parameters');
  return Math.ceil(designEffect*2*p*(1-p)*((alphaZ+powerZ)/delta)**2);
}
const readJSON=p=>JSON.parse(readFileSync(p,'utf8'));
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const [metaFile,dataFile,aliasFile]=process.argv.slice(2);
    const c=readJSON(new URL('../../app/data/champions.json',import.meta.url)), ids=readJSON(new URL('../../app/data/heroes.json',import.meta.url));
    if(metaFile==='--existing-meta'&&!dataFile){
      console.log(JSON.stringify(existingMeta(readJSON(new URL('../../app/data/meta.json',import.meta.url)),catalog(c,ids)),null,2));
    }else if(metaFile==='--compare'&&dataFile&&aliasFile){
      const a=readJSON(dataFile),b=readJSON(aliasFile);
      console.log(JSON.stringify({...diffSnapshots(a,b),cohortRelation:compareCohorts(a,b)},null,2));
    }else{
    if(!metaFile||!dataFile||process.argv.length>5)fail('Usage: node lab/research/acquire.mjs manifest.json records.csv|json [localized-aliases.json]');
    const rows=dataFile.endsWith('.csv')?parseCSV(readFileSync(dataFile,'utf8')):dataFile.endsWith('.json')?readJSON(dataFile):fail('Expected CSV or JSON');
    const result=ingest(readJSON(metaFile),rows,catalog(c,ids,aliasFile?readJSON(aliasFile):{}));
    result.inputSHA256=Object.fromEntries([['manifest',metaFile],['records',dataFile],...(aliasFile?[['aliases',aliasFile]]:[])].map(([k,p])=>[k,createHash('sha256').update(readFileSync(p)).digest('hex')]));
    // stdout only; operator stores permitted exports outside Git and may retain previous content by hash.
    console.log(JSON.stringify(result,null,2));if(result.quality.errors.length||result.quality.contradictions.length)process.exitCode=1;
    }
  }catch(e){console.error(e.message);process.exitCode=1;}
}
