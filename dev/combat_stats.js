// Ordered, read-only combat stat phases; callers supply current state explicitly.
// Shared penetration stage. Legacy static valuation intentionally clamps signed targets first.
function resolveResistancePair(armor,mr,armorPct,armorFlat,magicPct,magicFlat,policy='signed'){
 if(policy==='legacy-clamp'){armor=Math.max(0,armor);mr=Math.max(0,mr);}
 else if(policy!=='signed')throw Error('Unknown resistance policy');
 return {armor:resist10b(armor,armorPct,armorFlat),mr:resist10b(mr,magicPct,magicFlat)};
}
// Defense phases consume raw contributions; no additive shortcut for tenacity.
function resolveTenacity(rows,perseverance,ramped){const values=rows.map(row=>row.value);if(perseverance)values.push(10);if(ramped)values.push(20);return 1-values.reduce((a,v)=>a*(1-Math.min(100,Math.max(0,v))/100),1);}
function resolveHealShieldMultiplier(stat,warmog,revitalize,hpFraction){return (1+(stat||0)/100)*(warmog?1.3:1)*(revitalize?(hpFraction<.4?1.15:1.05):1);}
 const statChange=(audit,key,source,before,after)=>{if(audit&&Number.isFinite(before)&&Number.isFinite(after)&&before!==after)audit.push({key,source,before,after,delta:after-before});return after;};
 const statAdd=(audit,key,source,before,value)=>statChange(audit,key,source,before,before+value);
 const statMultiply=(audit,key,source,before,factor)=>statChange(audit,key,source,before,before*factor);
 function resolveCombatStats({snap,s,base,defense,has,rune,ownPct,dyn,t,o,vayne,conq,lv,expanded,ownMax,apBase,apMult,ext,yi,guin,lt,db,staticAS},audit=null){const focus=rune('Absolute Focus')&&ownPct()>70?1:0;
  let ad=s.ad;
  ad=statAdd(audit,'ad',"Sterak's Gage · defense model",ad,defense&&has("Sterak's Gage")?.5*base.ad:0);
  ad=statAdd(audit,'ad','R8 champion AD state',ad,r8AD(dyn,t));
  ad=statAdd(audit,'ad','R7 champion AD state',ad,r7AD(dyn,t,s.ad));
  ad=statAdd(audit,'ad','R6 champion AD state',ad,r6AD(dyn,t,o.level));
  ad=statAdd(audit,'ad','Legacy Vayne R',ad,vayne&&o.championUltRank&&t<[8,10,12][o.championUltRank-1]?[40,50,60][o.championUltRank-1]:0);
  ad=statAdd(audit,'ad','Conqueror / Absolute Focus',ad,o.adaptiveMagic?0:conq*lv(3,5)+focus*lv(2,18));
  if(expanded&&has("Overlord's Bloodmail")){ad=statAdd(audit,'ad',"Overlord's Bloodmail · bonus HP",ad,.025*Math.max(0,ownMax-base.hp));ad=statMultiply(audit,'ad',"Overlord's Bloodmail · missing HP",ad,1+.09*Math.min(1,(100-ownPct())/70));}
  let ap=statChange(audit,'ap','Riftmaker · bonus HP',snap.s.ap,apBase);
  ap=statAdd(audit,'ap','Veigar · initial / accumulated stacks',ap,dyn?.r5&&snap.n==='Veigar'?dyn.r5.stacks:0);
  ap=statAdd(audit,'ap','Conqueror / Absolute Focus',ap,o.adaptiveMagic?conq*lv(5,8.33)+focus*lv(3.3,30):0);
  ap=statMultiply(audit,'ap',"Rabadon's Deathcap",ap,apMult);
  ap=statMultiply(audit,'ap','Blackfire Torch · active burn',ap,expanded&&has('Blackfire Torch')&&t<ext.blackEnd+1e-8?1.04:1);
  let extra=statChange(audit,'extraAS','Phantom Dancer',0,expanded&&has('Phantom Dancer')&&t<ext.pdUntil?ext.pd*6:0);
  extra=statAdd(audit,'extraAS','R8 champion AS state',extra,r8AS(dyn,t));
  extra=statAdd(audit,'extraAS','R7 champion AS state',extra,r7AS(dyn,t));
  extra=statAdd(audit,'extraAS','R6 champion AS state',extra,r6AS(dyn,t,o.level));
  extra=statAdd(audit,'extraAS','Ezreal / Lee Sin state',extra,dyn?dyn.ezStacks*13+(dyn.flurry>0?40:0):0);
  extra=statAdd(audit,'extraAS','Legacy Master Yi R',extra,yi&&o.championUltRank&&t<7?[30,60,90][o.championUltRank-1]:0);
  extra=statAdd(audit,'extraAS',"Guinsoo's Rageblade",extra,guin*8);
  extra=statAdd(audit,'extraAS','Lethal Tempo',extra,lt*(o.source==='riot'?(o.ranged?6.4:8):(o.ranged?4.8:6)));
  extra=statAdd(audit,'extraAS','Legend: Alacrity',extra,rune('Legend: Alacrity')?3+1.5*o.legend:0);
  const as=attackSpeed10(snap.n,o.level,s.as+extra,db),z={ad,ap,bad:Math.max(0,ad-base.ad),as:as?.value??0,bonusAS:(as?.bonus??0)*100};
  if(staticAS&&as)statChange(audit,'attackSpeed','Generic AS model / cap',staticAS.value,as.value);
  const final=dyn?.r9?r9Stats(dyn,t,z,as,staticAS,s.as+extra,s.crit,o.level,db,base):z;
  if(dyn?.r9){statChange(audit,'ad',snap.n+' · special conversion',z.ad,final.ad);if(staticAS&&as)statChange(audit,'attackSpeed',snap.n+' · special conversion',z.as,final.as);statChange(audit,'crit',snap.n+' · special conversion / cap',s.crit,final.crit);}
  return final;
 }
 function sampleCombatStats({stats,s,ownMax,ownPct,statStateRefs,resistStateRefs,ext,guin,lt,conq,cleave,light,dark},ar,mr){const modifiers=[],z=stats(modifiers);return {phase:'pre-hit-resolution',ad:z.ad,ap:z.ap,attackSpeed:z.as,crit:z.crit??s.crit,bonusAD:z.bad,bonusAS:z.bonusAS,maxHP:ownMax,ownHPPct:ownPct(),effectiveArmor:ar,effectiveMR:mr,modifiers,stateEventIds:{...statStateRefs,...resistStateRefs},stacks:{pd:ext.pd,blood:ext.blood,guin,lt,conq,cleave,light,dark}};}
 function resolveTargetResists({target,s,cleave,dyn,t,dark,expanded,ext,advanced,o,a2}){const armor=target.armor*(target.armor>0?(1-.06*cleave)*(1-r8Shred(dyn,t,'physical'))*(dyn?.r7&&t<dyn.r7.shredUntil?.8:1)*(dyn?.r5&&t<dyn.r5.shredUntil?1-dyn.r5.shred:1):1),mr=target.mr*(target.mr>0?(1-r8Shred(dyn,t,'magic'))*(expanded?1-.075*ext.blood:1):1)-(advanced&&o.proximity&&t<=a2.fogEnd+1e-8?10:0);return resolveResistancePair(armor,mr,Math.min(100,s.armorPenPct+10*dark),s.flatArmorPen,Math.min(100,s.magicPenPct+10*dark),s.flatMagicPen);}

// Static valuation intentionally retains historical assumptions; explicit settings, no UI state.
function resolveLegacyValuationContext(snap,target,settings){const s=snap.s;const {armor:ar,mr}=resolveResistancePair(target.armor,target.mr,labNum(s.armorPenPct,0,100),s.flatArmorPen,labNum(s.magicPenPct,0,100),s.flatMagicPen,'legacy-clamp');const pa=labNum(settings.physical,0,100),ma=Math.min(100-pa,labNum(settings.magic,0,100)),tr=100-pa-ma;const critSpecial83=new Set(['Ashe','Jhin','Senna','Yasuo','Yone','Tryndamere','Graves','Kalista','Lucian','Zeri','Corki','Nilah','Smolder','Akshan','Urgot',"Bel'Veth"]);const critModel=!critSpecial83.has(snap.n);const critMult=snap.items.includes('Infinity Edge')?2.3:2;return {model:'legacy-static-valuation',resistancePolicy:'clamp-negative-target-before-penetration',conditionalPolicy:'inventory-only; no timed combat modifiers',ar,mr,pa,ma,tr,critModel,critMult,hits:settings.hits,rawAD:settings.rawAD,rawAP:settings.rawAP,rawTrue:settings.rawTrue};}
function resolveLegacyValuationMetrics(snap,target,settings,context=null){if(!snap)return null;const s=snap.s,{ar,mr,pa,ma,tr,critModel,critMult,hits,rawAD,rawAP,rawTrue}=context??resolveLegacyValuationContext(snap,target,settings);const factor=(pa*dmgFactor6(s.armor)+ma*dmgFactor6(s.mr)+tr)/100;const hit=s.ad*dmgFactor6(ar);const expectedHit=critModel?hit*(1+labNum(s.crit,0,100)/100*(critMult-1)):hit;return {expectedHit,critModel,critMult,ehp:s.hp/factor,physicalEhp:s.hp/dmgFactor6(s.armor),magicEhp:s.hp/dmgFactor6(s.mr),hit,autoScenario:hit*hits,ap:s.ap,healShield:s.healShield,haste:s.haste,as:s.as,crit:s.crit,ar,mr,packet:rawAD*dmgFactor6(ar)+rawAP*dmgFactor6(mr)+rawTrue}}
