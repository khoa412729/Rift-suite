// CSE II exploratory research, not imported by the app.
// All alternatives are fixed in advance. Existing labels have been opened:
// descriptive regression only, no independent validation and no model selection.
import {fileURLToPath} from 'node:url';
import {loadData} from '../../app/build.mjs';
import {counterBench, held, interval} from '../bench.mjs';
import {FACET_IDS, against, edge, meet} from '../meet.js';
import {traceRow, causeOf} from '../trace.mjs';

export const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
export const trimmed = (a, fraction = 0.1) => {
  const sorted = [...a].sort((x, y) => x-y), cut = Math.floor(a.length * fraction);
  return mean(sorted.slice(cut, sorted.length-cut));
};
export const median = a => {
  const s = [...a].sort((x,y) => x-y), n = s.length;
  return n ? (s[(n-1)>>1] + s[n>>1])/2 : 0;
};
// A deterministic role pool formed exclusively from the known roster, not labels.
// Keep both tested endpoints outside the reference pool, including reverse pairs.
export function referencePool(names, assigned, fold, a, b) {
  return names.filter(n => assigned(n) !== fold && n !== a && n !== b);
}
export function residual(raw, a, b, pool, {center = mean, shrink = 1, scale = false, roleA, roleB, inRole = () => true} = {}) {
  const row = (n, role) => {
    const p = role ? pool.filter(x => inRole(x, role)) : pool;
    return p.map(x => raw(n,x));
  };
  const x = row(a, roleB), y = row(b, roleA);
  const value = raw(a,b) - shrink*(center(x)-center(y));
  if (!scale) return value;
  const dev = z => { const m=median(z);return median(z.map(v=>Math.abs(v-m))); };
  return value/Math.max(1e-9, 1.4826*(dev(x)+dev(y))/2);
}
export const foldFor = (name, n = 5) => {
  let h = 2166136261;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619)>>>0;
  return h%n;
};
const beat=(a,b)=>a>b?1:a<b?0:0.5;
const round=x=>+x.toFixed(6);
const sum=(l,f)=>l.reduce((s,x)=>s+f(x),0);

export function evaluate(data, core, opts={}) {
  const {where, others, listing} = counterBench(data), names = Object.keys(core.champions).filter(n=>data.builds[n]);
  const cache = new Map();
  const parts=(a,b)=>{
    const k=a+'|'+b;
    if(!cache.has(k)){
      const {gain,loss}=meet(core,a,b), row=Object.fromEntries(FACET_IDS.map(id=>[id,0]));
      for(const p of gain) row[p.id]+=p.w;
      for(const p of loss) row[p.id]-=p.w;
      cache.set(k,row);
    }
    return cache.get(k);
  };
  const raw=(a,b)=>sum(Object.values(parts(a,b)),v=>v);
  const inRole=(n,l)=>Boolean(data.builds[n]?.[l]);
  // Existing production references are fixed in this experiment and may have
  // seen these labels. For fair counterfactuals, report them as references,
  // not fresh fold-trained models.
  const prod=(a,b)=>edge(core,a,b);
  const shown=(a,b)=>sum(against(core,a,[{name:b,near:1}]),v=>v.w);
  const shownRole=(a,b,la,lb)=>sum(against(core,a,[{name:b,lane:lb,near:1}]),v=>v.w);
  const wr=(a,l)=>data.meta.lanes[l]?.[a]?.[0] ?? 50;
  const variants={
    raw: raw, production:prod, shown, shown_role:shownRole,
    meta:(a,b,la,lb)=>wr(a,la)-wr(b,lb),
    listing,
    uniform:(a,b,la,lb,p)=>residual(raw,a,b,p),
    role_pool:(a,b,la,lb,p)=>residual(raw,a,b,p,{roleA:la,roleB:lb,inRole}),
    robust_median:(a,b,la,lb,p)=>residual(raw,a,b,p,{center:median}),
    trimmed_10:(a,b,la,lb,p)=>residual(raw,a,b,p,{center:trimmed}),
    shrink_half:(a,b,la,lb,p)=>residual(raw,a,b,p,{shrink:0.5}),
    robust_scaled:(a,b,la,lb,p)=>residual(raw,a,b,p,{center:median,scale:true})
  };
  // Exactly one test fold per unordered label, keyed by the canonical name.
  // No alternatives use labels to fit coefficients or select candidates.
  const dev=data.counters.filter(x=>!held(x));
  const rows=Object.fromEntries(Object.keys(variants).map(k=>[k,[]]));
  const counts={};
  for(const c of dev){
    const [la,lb]=where(c.by,c.vs), f=foldFor([c.by,c.vs].sort()[0]);
    const pool=referencePool(names,foldFor,f,c.by,c.vs), peers=others(c);
    counts[f]=(counts[f]??0)+1;
    for(const [id,score] of Object.entries(variants)){
      // All candidates in this contest share the same held-out reference pool;
      // exclude any evaluated candidate itself, too.
      const scoreAt=(a,b,x,y)=>score(a,b,x,y,pool.filter(n=>n!==a&&n!==b));
      const e=scoreAt(c.by,c.vs,la,lb), side=beat(e,scoreAt(c.vs,c.by,lb,la));
      const rank=mean(peers.map(n=>beat(e,scoreAt(n,c.vs,la,lb))));
      rows[id].push({key:[c.by,c.vs],side,rank,fold:f,context:la===lb?la:'cross-role'});
    }
  }
  const models=Object.fromEntries(Object.entries(rows).map(([id,r])=>{
    const dif=r.map((x,i)=>({...x,delta:x.side-rows.production[i].side}));
    return [id,{n:r.length,side:round(mean(r.map(x=>x.side))),rank:round(mean(r.map(x=>x.rank))),deltaSideCI:interval(dif,x=>x.delta,opts.bootstrap??1000).map(round),groups:Object.fromEntries(Object.entries(Object.groupBy(r,x=>x.context)).map(([key,z])=>[key,{n:z.length,side:round(mean(z.map(x=>x.side)))}]))}];
  }));
  // Isolate facet effects from normalization while holding coefficients fixed.
  // This follows meet's production edge centering over the 60 most picked names.
  const use={};
  for(const table of Object.values(data.meta.lanes))for(const [n,r] of Object.entries(table))if(names.includes(n))use[n]=(use[n]??0)+r[1];
  const crowd=Object.entries(use).sort((a,b)=>b[1]-a[1]).slice(0,60);
  const centers=new Map(), center=(a,id)=>{
    const k=a+'|'+id;
    if(!centers.has(k)){
      const p=crowd.filter(([n])=>n!==a);
      centers.set(k,sum(p,([n,w])=>parts(a,n)[id]*w)/sum(p,x=>x[1]));
    }
    return centers.get(k);
  };
  const errors={}, ablation=Object.fromEntries(FACET_IDS.map(id=>[id,{fixes:0,breaks:0,ties:0}]));
  let maxResidual=0;
  for(const c of dev){
    const tr=traceRow(core,{where,others},c), original=prod(c.by,c.vs);
    const reconstructed=raw(c.by,c.vs)-sum(FACET_IDS,id=>center(c.by,id)-center(c.vs,id));
    maxResidual=Math.max(maxResidual,Math.abs(reconstructed-original));
    if(original<=0)errors[causeOf(tr)]=(errors[causeOf(tr)]??0)+1;
    for(const id of FACET_IDS){
      const v=original-(parts(c.by,c.vs)[id]-center(c.by,id)+center(c.vs,id));
      if(original<=0&&v>0)ablation[id].fixes++;
      if(original>0&&v<=0)ablation[id].breaks++;
      if(Math.abs(v)<1e-9)ablation[id].ties++;
    }
  }
  return {protocol:{labels:'389 previously seen development labels; no new independent evidence',folds:'5 deterministic name groups; fold assigned once by canonical endpoint, both endpoints and fold peers excluded from each alternative reference pool',coefficients:'unchanged production weights, no fitted variants',metrics:'side and conditional rank using existing hand-written labels; paired endpoint bootstrap, 95% CI; exploratory comparisons only',rolePool:'role-conditioned reference pool; raw does not change by role, not a role-specific damage model',testRows:counts},models,trace:{errors,ablation,maxProductionReconstructionError:maxResidual}};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const data=loadData(), core={...data.core,meta:data.meta,builds:data.builds};
  console.log(JSON.stringify(evaluate(data,core),null,2));
}
