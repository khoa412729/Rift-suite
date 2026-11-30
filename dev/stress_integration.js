// Deterministic cross-subsystem matrix. No client-calibration claim.
()=>{
 const check=(ok,msg)=>{if(!ok)throw Error(msg)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),near=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-7*Math.max(1,Math.abs(a),Math.abs(b));
 const packs=[
  {items:["Liandry's Torment",'Riftmaker','Blackfire Torch'],runes:['Arcane Comet','Scorch']},
  {items:['Black Cleaver',"Guinsoo's Rageblade",'Blade of the Ruined King'],runes:['Lethal Tempo']},
  {items:["Death's Dance",'Bloodthirster',"Warmog's Armor"],runes:['Conqueror','Revitalize']},
  {items:['Dusk and Dawn',"Nashor's Tooth",'Spear of Shojin'],runes:['Electrocute']}
 ];
 const names=['Lux','Brand','Darius','Master Yi','Ahri','Jax','Jhin','Graves','Senna','Nasus','Twitch','Tristana'];
 const contexts=[{seconds:12,hp:100000,armor:120,mr:90,defEnabled:true,defText:'0 magic 250 ability\n2 physical 200 crit\n4 stun 1',defAS:1,defAuto:100},{seconds:8,hp:700,armor:-30,mr:-20,defEnabled:false},{seconds:15,hp:100000,armor:200,mr:150,defEnabled:true,defText:'1 physical 100000 auto',defAS:0,defAuto:0}];
 const out={cases:0,builds:0,partial:0,packets:0,causalLinks:0,targetKills:0,playerDeaths:0,checks:0};
 const ck=(v,m)=>{out.checks++;check(v,m)};
 for(const n of names)for(const [i,pack] of packs.entries())for(const [j,context] of contexts.entries()){
  const tag=n+'/'+i+'/'+j,s={...defaultLabR3(n),...context,level:15,budget:100000,mode:j===1?'auto':'mixed',attackMode:j===2?'manual':'automatic',manualAAText:j===2?'0 0.05 1 2 4':'',dynamic:true,allowTemplate:true,allowBaseline:true,itemOverlay:true,advancedOverlay:true,itemsA:pack.items,runesA:pack.runes.filter(r=>context.defEnabled||r!=='Revitalize'),itemsB:[],runesB:[],compare:true};
  const before=JSON.stringify(s),report=ResearchAPI.compare(s);ck(eq(report,ResearchAPI.compare(s)),tag+' repeatability');ck(JSON.stringify(s)===before,tag+' session isolation');
  const swapped=ResearchAPI.compare({...s,itemsA:s.itemsB,runesA:s.runesB,itemsB:s.itemsA,runesB:s.runesA});ck(eq(report.A,swapped.B)&&eq(report.B,swapped.A),tag+' A/B order isolation');
  for(const k of ['A','B']){
   const run=report[k],id=tag+'/'+k;ck(run?.result?.status==='partial',id+' expected modeled result '+JSON.stringify(run?.error??run?.result?.status));
   const r=run.result,a=ResearchAPI.auditLedger(run);ck(a.status==='RECORDED',id+' audit '+JSON.stringify(a.errors));
   const plain=labRunR3({...ResearchAPI.config(s,k),traceEvents:false},s['items'+k]),copy=JSON.parse(JSON.stringify(run));delete copy.result.traceEvents;delete copy.result.options.traceEvents;ck(eq(copy,plain),id+' trace-off parity');
   const z=ResearchAPI.calculate(s,k);ck(eq(z.snap,run.snap),id+' snapshot parity');ck(z.contributions.every(v=>v.total===null||near((v.base??0)+v.raw+v.resolverAdjustment,v.total)),id+' stat conservation');
   const damage=r.rows.filter(x=>['physical','magic','true'].includes(x.kind));ck(near(r.damage,damage.reduce((v,x)=>v+x.damage,0))&&near(r.effective,damage.reduce((v,x)=>v+x.effective,0)),id+' damage row totals');ck(r.effective<=s.hp*s.targetHPPct/100+1e-7&&r.effective<=r.damage+1e-7,id+' effective bounds');
   ck(damage.every(x=>Number.isFinite(x.damage)&&x.damage>=0&&x.effective>=0&&x.effective<=x.damage+1e-7&&x.hp>=0),id+' finite packet bounds');
   ck(!r.defense||(r.defense.hp>=0&&r.defense.hp<=r.defense.maxHP+1e-7&&r.defense.remainingShield>=0),id+' defense bounds');
   ck(j!==2||(r.manualAttacks.length===5&&r.attacks===r.manualAttacks.filter(x=>x.status==='executed').length&&r.manualAttacks.every(x=>['executed','blocked','not-reached'].includes(x.status))),id+' manual terminal outcomes');
   out.builds++;out.partial++;out.packets+=r.rows.length;out.causalLinks+=a.causalLinks;out.targetKills+=Number(r.killTime!=null);out.playerDeaths+=Number(r.defense?.deathTime!=null);
  }out.cases++;
 }
 return out;
}
