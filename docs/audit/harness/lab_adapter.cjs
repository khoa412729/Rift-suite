'use strict';
// Audit-only: execute original selected source functions, no runtime patch or formula replacement.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..'), read=p=>fs.readFileSync(path.join(root,p),'utf8');
const db=JSON.parse(read('laboratory/core/Rift_Data_Pack_7_3g_v10_4_5_R2.json'));
const ctx=vm.createContext({}); 
for(const f of ['combat_stats.js','combat_events.js','combat_inventory.js','combat_defense.js']) vm.runInContext(read('laboratory/dev/'+f),ctx,{filename:f});
function oneLine(source,prefix){const rows=source.split(/\r?\n/).filter(l=>l.startsWith(prefix));if(rows.length!==1)throw Error('source extraction ambiguity: '+prefix);return rows[0];}
vm.runInContext(oneLine(read('laboratory/dev/engine_part2.js'),'function championStatsAt('),ctx);
vm.runInContext(oneLine(read('strategy/v1c/src/core_engine.js'),'const RUNE_TREES='),ctx);
const call=(fn,...args)=>{ctx.args=args;return vm.runInContext(fn+'(...args)',ctx)};
const pick=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o[k]]));
function legacy(r){const snap={n:'Master Yi',items:[],s:{armorPenPct:0,flatArmorPen:0,magicPenPct:0,flatMagicPen:0,armor:0,mr:0,hp:200,ad:100,crit:0},base:{}};
 const target={armor:r,mr:0},settings={physical:100,magic:0,rawAD:100,rawAP:0,rawTrue:0,hits:1}; 
 const c=call('resolveLegacyValuationContext',snap,target,settings);
 return {crit:c.critMult,packet:call('resolveLegacyValuationMetrics',snap,target,settings,c).packet};}
function defense(i,id){let events=id==='S01'?[{t:0,kind:'physicalshield',amount:i.physical_shield,arg:'1'},{t:0,kind:'shield',amount:i.universal_shield,arg:'1'},{t:i.hit_at_ms/1000,kind:'physical',amount:i.raw_physical}]:[{t:0,kind:'magicshield',amount:i.magic_shield,arg:'1'},{t:i.hit_at_ms/1000,kind:'magic',amount:i.raw_magic}];
 const s={hp:i.hp,armor:i.armor??0,mr:i.mr??0,healShield:0}, o={level:1,seconds:i.hit_at_ms/1000,ownHP:100,legend:0,defense:{events}};
 const d=call('defense1047',{s,base:s,items:[]},o,[],db);
 for(let t=0;t<=i.hit_at_ms;t+=50)d.tick(t/1000,i.hp,0);
 const z=d.finish(0);return {absorbed:z.totals.shieldAbsorbed,hp_loss:z.totals.hpLoss,hp_remaining:z.hp,shield_remaining:z.remainingShield,ledger:z.ledger};}
function rune(){const pinned=JSON.parse(read('laboratory/source/rune_layout_7_3g.json'));
 const html=read('laboratory/Rift_Laboratory_v1_1_preview.html');const m=html.match(/const RUNE_LAYOUT=freezeCore\((\{[^\r\n]*\})\);/);
 if(!m) return {unsupported:'cannot extract actual embedded RUNE_LAYOUT'};
 const built=JSON.parse(m[1]);const locate=(rows)=>{const a=[];for(const [tree,rs] of Object.entries(rows))rs.forEach((r,k)=>{if(r.includes('Nimbus Cloak'))a.push({tree,row:k+1})});if(a.length!==1)throw Error('rune occurrence count');return a[0];};
 return {lab_pinned:locate(pinned.rows),lab_build_provisional:locate(built.rows),strategy:locate(vm.runInContext('RUNE_TREES',ctx)),provisional:built.provisional?.['Nimbus Cloak']??null};}
function run(v){const i=v.input,id=v.id;
 if(/^R0[1-6]$/.test(id)){const r=call('resist10b',i.resistance,i.penetration_fraction*100,i.penetration_flat),m=call('dmgFactor6',r);return {effective_resistance:r,multiplier:m,post_resistance:i.raw_physical*m};}
 if(id==='R07')return {lab_legacy:legacy(i.resistance).packet};
 if(id.startsWith('D'))return call('packet10b',i.raw,{armor:i.armor,mr:i.mr});
 if(id.startsWith('G'))return pick(call('championStatsAt',i.champion,i.level,db),['hp','ad','armor','mr']);
 if(/^A0[1-4]$/.test(id)){const a=call('attackSpeed10','Master Yi',i.level,i.item_bonus_fraction*100,db);return {uncapped:a.uncapped,attacks_per_second:a.value};}
 if(id==='C01')return {lab_legacy_valuation_without_IE:legacy(0).crit};
 if(id==='S01'||id==='S02')return defense(i,id);
 if(id==='T01'){const c=call('createCombatEvents',{enabled:true,now:()=>i.time_ms/1000,timeline:[],dynamic:null,getDefense:()=>null});c.emit('audit-probe','synthetic');return {lab_rounded_s:c.trace[0].t,lab_original_ms:null,native:c.trace[0]};}
 if(id==='V01')return {native:call('resist10b',100,i.penetration_fraction*100,0)};
 if(id==='V02')return {native:call('packet10b',i.raw,{armor:i.armor,mr:i.mr})};
 if(id==='V03')return {clamped:call('championStatsAt','Master Yi',i.level,db),level15:call('championStatsAt','Master Yi',15,db),as:call('attackSpeed10','Master Yi',i.level,0,db)};
 if(id==='K02')return rune();
 return {unsupported:'no equivalent Lab adapter for this vector'};
}
const pack=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));const result={};
for(const v of pack.vectors){try{result[v.id]=run(v)}catch(e){result[v.id]={error:String(e),stack:String(e.stack)}}}
process.stdout.write(JSON.stringify(result));
