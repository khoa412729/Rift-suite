// Verify modeled producer ancestry without claiming client-calibrated poison mechanics.
()=>{
 const ck=(ok,msg)=>{if(!ok)throw Error(msg)},out={cases:0,applications:0,poolTicks:0,venomTicks:0};
 for(const [mode,text,attackMode,manualAAText,seconds] of [['script','0 W-pool 1','automatic','',12],['mixed','0 W-pool 1','automatic','',12],['mixed','0 W-pool 1','manual','0 4 10',18],['script','0 W-pool 4\n12 W-pool 4','automatic','',24]]){
  const s={...defaultLabR3('Twitch'),level:15,mode,text,attackMode,manualAAText,seconds,hp:100000,itemsA:[],runesA:[],allowBaseline:true,dynamic:true},cfg=ResearchAPI.config(s,'A'),r=labRunR3(cfg,[]),l=ResearchAPI.ledger(r),plain=labRunR3({...cfg,traceEvents:false},[]),copy=JSON.parse(JSON.stringify(r));delete copy.result.traceEvents;delete copy.result.options.traceEvents;
  ck(JSON.stringify(copy)===JSON.stringify(plain),'trace-off parity');ck(ResearchAPI.auditLedger(r).status==='RECORDED','audit '+JSON.stringify(ResearchAPI.auditLedger(r).errors));
  const pool=l.persistent.filter(x=>x.source==='Twitch · Venom Cask'),venom=l.persistent.filter(x=>x.source==='Twitch · Deadly Venom'),pt=pool.flatMap(x=>x.ticks),vt=venom.flatMap(x=>x.ticks),va=venom.flatMap(x=>x.applications),rows=l.outgoing.filter(x=>x.source==='Twitch · Deadly Venom');
  ck(pool.length>0&&pool.every(x=>x.status==='schedule-exhausted'&&x.ticks.length===3&&x.applications.every(a=>l.actions.some(y=>y.id===a.parentDispatchId&&y.kind==='schedule-dispatch'))),'pool cast and tick identity');
  ck(va.length>0&&va.every(a=>pt.some(t=>t.dispatchId===a.parentDispatchId)||l.actions.some(y=>y.id===a.parentDispatchId&&y.kind==='real-auto')),'venom application from pool tick or real auto');
  ck(pt.every(t=>va.some(a=>a.parentDispatchId===t.dispatchId)),'each pool tick applies venom');
  ck(rows.length>0&&rows.length===vt.length&&rows.every(x=>vt.some(t=>t.dispatchId===x.dispatchId))&&venom.every(x=>x.ticks.every(t=>x.applications.some(a=>a.eventId===t.applicationEventId))),'damage packet ancestry');
  if(mode==='script'||attackMode==='manual')ck(venom.every(x=>x.status==='schedule-exhausted'),'venom expiration');
  if(text.includes('12 W'))ck(pool.length===2&&venom.length===2,'new lifecycle after expiration');
  out.cases++;out.applications+=va.length;out.poolTicks+=pt.length;out.venomTicks+=vt.length;
 }return out;
}
