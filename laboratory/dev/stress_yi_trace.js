// The modeled counter is traced; no claim about client-verified Double Strike rules.
()=>{
 const ck=(ok,msg)=>{if(!ok)throw Error(msg)},out={cases:0,procs:0,transitions:0,expirations:0};
 for(const adapter of [false,true])for(const items of [[],["Nashor's Tooth"]]){
  const s={...defaultLabR3('Master Yi'),level:15,mode:adapter?'auto':'mixed',text:adapter?'':'0 Q 1',adapter,dynamic:true,attackMode:'manual',manualAAText:'1.5 3 4.5 6 7.5 13.5 15 16.5 18',seconds:20,hp:100000,itemsA:items,runesA:[],allowBaseline:true,allowTemplate:true},cfg=ResearchAPI.config(s,'A'),r=labRunR3(cfg,items),plain=labRunR3({...cfg,traceEvents:false},items),l=ResearchAPI.ledger(r),copy=JSON.parse(JSON.stringify(r));delete copy.result.traceEvents;delete copy.result.options.traceEvents;
  ck(JSON.stringify(copy)===JSON.stringify(plain),'trace-off parity');const audit=ResearchAPI.auditLedger(r);ck(audit.status==='RECORDED','audit '+JSON.stringify(audit.errors));
  const source='Master Yi · Double Strike',states=l.stackTransitions.filter(x=>x.stateKey==='yi-double-strike'),procs=l.stackProcs.filter(x=>x.source===source),packets=l.outgoing.filter(x=>x.source===source),expiry=states.filter(x=>x.operation==='expire');
  ck(procs.length===2&&packets.length===2&&r.result.championExtra===2,'expected modeled procs '+JSON.stringify({adapter,items,procs:procs.length,packets:packets.length,extra:r.result.championExtra,attempts:r.result.manualAttacks}));ck(expiry.length>=1&&expiry.every(x=>x.after===0),'expiry');
  for(const p of procs){const contributions=p.contributionEventIds.map(id=>states.find(x=>x.eventId===id));ck(contributions.length===3&&contributions.every(x=>x&&l.actions.some(a=>a.id===x.dispatchId&&a.kind==='real-auto')),'three recorded stack contributions');ck(l.actions.some(a=>a.id===p.triggerDispatchId&&a.kind==='real-auto'),'real trigger');ck(packets.some(x=>x.dispatchId===p.dispatchId),'double strike packet ownership');ck(contributions.every(x=>x.time<=p.time&&p.time-x.time<8),'fresh stack window');}
  const second=procs[1];ck(second.contributionEventIds.every(id=>states.find(x=>x.eventId===id).time>=13),'no stale stack across expiry');
  out.cases++;out.procs+=procs.length;out.transitions+=states.length;out.expirations+=expiry.length;
 }return out;
}
