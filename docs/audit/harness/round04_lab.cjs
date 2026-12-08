'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const ctx=vm.createContext({});
for(const f of ['combat_stats.js','combat_inventory.js','combat_defense.js','combat_scheduler.js'])vm.runInContext(read('laboratory/dev/'+f),ctx,{filename:f});
const db=JSON.parse(read('laboratory/core/Rift_Data_Pack_7_3g_v10_4_5_R2.json'));
function call(f,...args){ctx.args=args;return vm.runInContext(f+'(...args)',ctx);}
function defense(events,seconds){const s={hp:200,armor:0,mr:0,healShield:0};return call('defense1047',{s,base:s,items:[]},{level:1,seconds,ownHP:100,legend:0,defense:{events}},[],db);}
function shield(i){const d=defense([{t:i.hit.at/1000,kind:i.hit.kind,amount:i.hit.amount}],i.hit.at/1000);
 for(const s of i.shields)d.grant(s.name,s.amount,s.duration/1000,s.kind);
 for(let t=0;t<=i.hit.at;t+=50)d.tick(t/1000,200,0);
 const r=d.finish(0);return {hp:r.hp,pools:Object.fromEntries(r.shields.map(s=>[s.name,s.value])),ledger:r.ledger};}
function timing(i){const d=defense([{t:0,kind:'shield',amount:i.shield,arg:'1'},{t:i.at/1000,kind:'physical',amount:i.incoming}],i.at/1000),order=[],runtime={hp:10000,attackCredit:1};let now=0;
 const req=[{id:'audit',time:i.at/1000,status:'pending'}];
 call('runCombatScheduler',{seconds:i.at/1000,step:.05,alive:()=>d.alive(),setTime:t=>{now=t},beforeEffects:()=>{d.tick(now,200,0);return d.alive()},effects:()=>{},castPhase:()=>{},attackPhase:tick=>{
 if(tick===i.at/50){order.push(...d.finish(0).ledger.filter(e=>e.t===i.at/1000).map(e=>e.kind));}
 call('dispatchCombatAttacks',{runtime,dyn:null,sequence:null,requests:req,o:{uptime:100},t:now,defense:d,stats:()=>({as:1}),attack:()=>order.push('attack-dispatch'),emit:()=>{},snap:{n:'Master Yi'},step:.05},tick);
 }});
 const r=d.finish(0);return {order,hp:r.hp,ledger:r.ledger,request:req[0]};}
const pack=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));let out={};for(const v of pack.vectors){try{if(v.id.startsWith('S'))out[v.id]=shield(v.input);else if(v.id.startsWith('T'))out[v.id]=timing(v.input);}catch(e){out[v.id]={error:String(e),stack:String(e.stack)}}}
console.log(JSON.stringify(out));
