// CSE II context, synergy and draft diagnostics. Research only; never bundled.
// These probes measure model behaviour, not in-game effects or match outcomes.
import {fileURLToPath} from 'node:url';
import {loadData} from '../../app/build.mjs';
import {kitOf} from '../unit.js';
import {measure} from '../measure.js';
import {meet} from '../meet.js';
import {pair} from '../pair.js';
import {scorePick} from '../../app/src/pick.js';
import {randomDraft, LANES} from '../../app/tests/load.mjs';
const sum=(l,f)=>l.reduce((s,v)=>s+f(v),0), mean=l=>l.length?sum(l,x=>x)/l.length:0;
const round=x=>Number(x.toFixed(6));
const inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;

export function available(g, unavailable, otherUnavailable) {
  const by=(Array.isArray(g.by)?g.by:[g.by]).filter(Boolean);
  const vs=(Array.isArray(g.vs)?g.vs:[g.vs]).filter(Boolean);
  // 'all available' is deliberately conservative for multi-ability references.
  // This is feature masking, not a statement about actual success probabilities.
  return by.every(k=>!unavailable.has(k))&&vs.every(k=>!otherUnavailable.has(k));
}
export function interactionScore({gain,loss},ownUnavailable=new Set(),foeUnavailable=new Set()){
 return sum(gain.filter(x=>available(x,ownUnavailable,foeUnavailable)),x=>x.w)-sum(loss.filter(x=>available(x,foeUnavailable,ownUnavailable)),x=>x.w);
}
export const synergyScore=l=>l.length?l[0].w+sum(l.slice(1),x=>x.w*.3):0;
export function collisions(l){
 const use={};
 for(const g of l){
   if(!g.by)continue;
   const k=g.who[0]+'|'+g.by;
   (use[k]??=[]).push(g.id);
 }
 return Object.entries(use).filter(([,ids])=>ids.length>1).map(([key,ids])=>({key,ids}));
}
const strength=r=>['meta','patch','main'].includes(r.kind);
export function rankedBy(score, mode){
 const meta=sum(score.reasons.filter(strength),r=>r.score),fit=sum(score.reasons.filter(r=>!strength(r)),r=>r.score);
 if(mode==='production')return score.score;
 if(mode==='plain')return meta+fit;
 if(mode==='meta')return meta;
 if(mode==='fit')return fit;
 if(mode==='meta4')return 4*meta+fit;
 if(mode==='metaLow')return .8*meta+fit;
 throw Error('invalid ranking mode');
}
export function audit(data, core, samples=60){
 const facts={}, rollup={roleProfiles:0,roleVariableChampions:0,roleVariableDamage:0}, mech={n:0,withUltimateReference:0,flippedPre5:0,ownUltUnavailable:0,foeUltUnavailable:0,emptyReasons:0}, synergy={pairs:0,noRules:0,oneDirection:0,twoDirections:0,repeatedSetup:0,pre5Reduction:0,ids:{}};
 for(const n of Object.keys(core.champions)){
   const kit=kitOf(core,n);
   for(const {key,f} of kit)for(const flag of f.has){
     const row=facts[flag]??={all:0,ultimate:0};
     row.all++;row.ultimate+=Number(key==='R');
   }
   if(!data.builds[n])continue;
   const ms=Object.keys(data.builds[n]).map(l=>measure(core,n,l));
   rollup.roleProfiles+=ms.length;
   if(ms.length>1){
      rollup.roleVariableChampions++;
      if(new Set(ms.map(m=>m.deal.all)).size>1)rollup.roleVariableDamage++;
   }
 }
 for(const c of data.counters){
   const m=meet(core,c.by,c.vs), raw=interactionScore(m), noR=new Set(['R']), pre=interactionScore(m,noR,noR);
   mech.n++;
   if([...m.gain,...m.loss].some(g=>g.by?.includes('R')||g.vs?.includes('R')))mech.withUltimateReference++;
   if(Math.sign(raw)!==Math.sign(pre))mech.flippedPre5++;
   if(Math.sign(raw)!==Math.sign(interactionScore(m,noR,new Set())))mech.ownUltUnavailable++;
   if(Math.sign(raw)!==Math.sign(interactionScore(m,new Set(),noR)))mech.foeUltUnavailable++;
   if(!m.gain.length&&!m.loss.length)mech.emptyReasons++;
 }
 // Each unordered curated pair counts once; directional metadata may reveal
 // asymmetry but two directions are not independent samples.
 for(const s of data.synergies){
   const l=pair(core,s.a,s.b);synergy.pairs++;
   if(!l.length)synergy.noRules++;
   const directions=new Set(l.map(g=>g.who[0])).size;
   if(directions===1)synergy.oneDirection++;
   if(directions===2)synergy.twoDirections++;
   if(collisions(l).length)synergy.repeatedSetup++;
   if(synergyScore(l.filter(g=>g.by!=='R'&&g.to!=='R'))<synergyScore(l))synergy.pre5Reduction++;
   for(const id of new Set(l.map(g=>g.id)))inc(synergy.ids,id);
 }
 const modes=['production','plain','meta','fit','meta4','metaLow'], draft={};
 for(let i=0;i<samples;i++){
   const d=randomDraft(200170+i,{me:false,full:true}),stage=['early','middle','late'][i%3];
   const cut=(o,n)=>Object.fromEntries(Object.entries(o).slice(0,n));
   if(stage==='early'){d.allies={};d.enemies=cut(d.enemies,1);}
   if(stage==='middle'){d.allies=cut(d.allies,2);d.enemies=cut(d.enemies,3);}
   const used=new Set([...Object.values(d.allies),...Object.values(d.enemies),...d.bans]);
   // Fixed pool-free draft; evaluate the actual scorePick function for each
   // legal role. The winner of production score equals suggestPicks top slot
   // in this setting; other ranks are explicitly counterfactual.
   const scores=Object.keys(data.builds).filter(n=>data.builds[n][d.lane]&&!used.has(n)).map(n=>scorePick(data,d,n));
   const winners={};
   for(const mode of modes)winners[mode]=[...scores].sort((a,b)=>rankedBy(b,mode)-rankedBy(a,mode)||a.name.localeCompare(b.name))[0];
   for(const mode of modes){
     const row=draft[stage]??={},o=row[mode]??={n:0,win:[],hasCounter:0,agreement:0,coverage:0,mid:new Set()}, w=winners[mode];
     if(!w)continue;
     o.n++;if(w.win!==null)o.win.push(w.win);
     if(w.reasons.some(r=>r.kind==='counter'))o.hasCounter++;
     if(w.name===winners.production.name)o.agreement++;
     if(w.reasons.some(r=>r.kind==='need'&&r.score>0))o.coverage++;
     if(d.lane==='mid')o.mid.add(w.name);
   }
 }
 const summary=Object.fromEntries(Object.entries(draft).map(([stage,rows])=>[stage,Object.fromEntries(Object.entries(rows).map(([mode,x])=>[mode,{n:x.n,meanBaselineWin:round(mean(x.win)),withKnownMeta:x.win.length,hasCuratedCounter:x.hasCounter,sameAsProduction:x.agreement,positiveNeed:x.coverage,uniqueMidSelections:x.mid.size}]))]));
 return {scope:'Current model behaviour on existing curated labels and deterministic synthetic drafts; not real win probabilities',facts,rollup,mech,synergy,draft:summary};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const data=loadData(),core={...data.core,meta:data.meta,builds:data.builds};
 console.log(JSON.stringify(audit(data,core,Number(process.argv[2]??60)),null,2));
}
