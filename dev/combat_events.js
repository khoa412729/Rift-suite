// Combat event boundary: one isolated channel per run; no DOM or combat formulas.
function createCombatEvents({enabled,now,timeline,dynamic,getDefense}){
 const trace=enabled?[]:null;let attackId=null;
 const nextId=()=>trace?'engine:'+trace.length:null;
 const emit=(kind,source,values={})=>{if(trace)trace.push({id:nextId(),t:+now().toFixed(2),kind,source,actionId:attackId,values});};
 function withAction(id,kind,source,values,fn){const prior=attackId;attackId=id;try{emit(kind,source,values);return fn();}finally{attackId=prior;}}
 // IDs are assigned from the actual scheduler entries, not reconstructed from time or source names.
 const scheduleIndex=trace&&timeline?new Map(timeline.map((ev,i)=>[ev,i])):null;
 const castIndex=trace&&timeline?new Map(timeline.flatMap((ev,i)=>ev.kind==='cast'?[[ev.stage,i]]:[])):null;
 if(trace&&dynamic)dynamic.traceLog=(i,kind,detail)=>emit('resource-log',kind,{resourceIndex:i,logKind:kind,action:detail?.action??null});
 function beginSchedule(ev){if(!scheduleIndex)return;const i=scheduleIndex.get(ev),st=ev.stage,cast=ev.kind==='impact'?castIndex.get(st):st?.parent&&st.parent!==st?castIndex.get(st.parent):undefined;attackId='schedule:'+i;emit('schedule-dispatch',ev.effect?.key??st?.name??ev.key,{scheduleIndex:i,eventKind:ev.kind,stageId:st?.id??null,castDispatchId:cast===undefined?null:'schedule:'+cast});}
 function endSchedule(ev,reason){if(!scheduleIndex)return;emit('schedule-result',ev.effect?.key??ev.stage?.name??ev.key,{scheduleIndex:scheduleIndex.get(ev),status:ev.kind==='external'||ev.stage?.executed?'executed':'skipped',reason:reason??(ev.stage?.executed?null:ev.stage?.status==='pending'?'stage not executed':ev.stage?.status??null),...(reason==='incoming CC'?{ccEventIds:getDefense()?.activeCC()??[]}: {})});attackId=null;}
 // Delayed effects carry the actual enqueue event, even if their originating dispatch is unknown.
 let deferredCount=0;
 let castAttemptCount=0,periodicCount=0;
 function runCastAttempt(source,meta,fn){const defense=getDefense(),blocked=!!defense?.blocked();if(!trace){if(blocked)defense.blockCast();else fn();return;}return withAction('cast-attempt:'+castAttemptCount++,'cast-attempt',source,{...meta,status:blocked?'skipped':'executed',reason:blocked?'incoming CC':null,ccEventIds:blocked?defense.activeCC():[]},()=>{if(blocked)defense.blockCast();else fn();});}
 function runPeriodic(source,due,fn,causePacketId=null){if(!trace)return fn();return withAction('periodic:'+periodicCount++,'periodic-dispatch',source,{due,causePacketId},fn);}
 // A persistent effect keeps its identity when refreshed; every actual tick has a distinct dispatch.
 let persistentCount=0,persistentTickCount=0;
 function applyPersistent(ref,source,next,end){if(!trace)return null;const previous=ref?.applicationEventId??null,id=ref?.id??'persistent:'+persistentCount++,applicationEventId=nextId();const current={id,applicationEventId,parentDispatchId:attackId};emit('persistent-application',source,{id,applicationEventId,previousApplicationEventId:previous,operation:ref?'refresh':'apply',nextTick:next,expiresAt:end});return current;}
 function tickPersistent(ref,source,due,fn){if(!ref)return fn();return withAction('persistent-tick:'+persistentTickCount++,'persistent-tick',source,{effectId:ref.id,applicationEventId:ref.applicationEventId,parentDispatchId:ref.parentDispatchId,due},fn);}
 function finishPersistent(ref,source){if(ref)emit('persistent-end',source,{effectId:ref.id,applicationEventId:ref.applicationEventId,reason:'no further scheduled ticks'});return null;}
 function enqueueTrace(source,due,meta={}){if(!trace)return null;const ref={dispatchId:'deferred:'+deferredCount++,parentDispatchId:attackId,scheduleEventId:nextId()};emit('deferred-enqueue',source,{...ref,due,...meta});return ref;}
 function runDeferred(ref,source,fn){if(!ref)return fn();return withAction(ref.dispatchId,'deferred-dispatch',source,{parentDispatchId:ref.parentDispatchId,scheduleEventId:ref.scheduleEventId},fn);}
 // Stack provenance is recorded at the actual mutation, never reconstructed from packet timestamps.
 let stackProcCount=0;
 const resistStateRefs={cleave:null,light:null,dark:null};
 const statStateRefs={pd:null,blood:null,guin:null,lt:null,conq:null};
 function statTransition(key,source,before,after,operation,expiresAt=null){if(!trace)return null;const ref=stackTransition(source,before,after,operation,expiresAt,{stateKey:key,previousStateEventId:statStateRefs[key]});statStateRefs[key]=ref;return ref;}
 function stackTransition(source,before,after,operation,expiresAt=null,provenance={}){if(!trace)return null;const id=nextId();emit('stack-transition',source,{before,after,operation,expiresAt,...provenance});return id;}
 function resistTransition(key,source,before,after,expiresAt,causePacketId=null){if(!trace)return;const previousStateEventId=resistStateRefs[key];resistStateRefs[key]=stackTransition(source,before,after,expiresAt===null?'expire':before===after?'refresh':'gain',expiresAt,{stateKey:key,previousStateEventId,causePacketId});}
 function stackProc(source,refs,fn){if(!trace)return fn();return withAction('stack-proc:'+stackProcCount++,'stack-proc',source,{triggerDispatchId:attackId,contributionEventIds:[...refs]},fn);}
 let defenseDispatchCount=0,defensePacketId=null;
 function withDefensePacket(id,fn){if(!trace)return fn();const prior=defensePacketId;defensePacketId=id;try{return fn();}finally{defensePacketId=prior;}}
 const defenseObserver=trace?{begin(origin,meta){const dispatchId='defense:'+defenseDispatchCount++;emit('defense-dispatch',origin,{dispatchId,...meta});return dispatchId;},log(index,kind,name,context,links){const id=nextId();emit('defense-log',name,{defenseIndex:index,defenseKind:kind,defenseDispatchId:context,packetId:defensePacketId,...links});return id;},lightState:()=>resistStateRefs.light}:null;
 return {trace,get actionId(){return attackId;},set actionId(id){attackId=id;},emit,nextId,beginSchedule,endSchedule,runCastAttempt,runPeriodic,applyPersistent,tickPersistent,finishPersistent,enqueueTrace,runDeferred,statTransition,stackTransition,resistTransition,stackProc,resistStateRefs,statStateRefs,withDefensePacket,defenseObserver};
}

// Projection is the read side of the same native event contract.
function projectCombatLedger(run){
  const r=run?.result,seq=r?.sequenceR4??r?.sequenceR3,number=x=>Number.isFinite(x)?x:null;
  const record=(stream,e,i,category,source,status,values={})=>({id:stream+':'+i,stream,index:i,time:number(e.t??e.at),kind:e.kind??e.type??'unclassified',category,source:source??null,status:status??null,values,rawEvent:e});
  const resourceKinds={'cast':'cast','blocked':'cast-blocked','skip':'cast-skipped','cooldown refund':'cooldown','charge gain':'charge','charge refund':'charge','shell gain':'charge','weapon reload':'ammo','Vi E recharge':'charge','Vi E charge used':'charge','Living Artillery cost':'resource','passive proc':'proc','Siphoning Strike lethal':'proc','Blaze detonation':'proc','bomb detonate':'proc','empower consumed':'proc','external':'external'};
  const defenseKinds={incoming:'damage-received',outgoing:'outgoing-observation',shield:'shield-granted','shield-expire':'shield-expired',heal:'healing',cc:'crowd-control',debuff:'debuff',cleanse:'cleanse',maxhp:'max-hp-change',death:'death'};
  const schedule=(seq?.timeline??[]).map((e,i)=>record('schedule',e,i,e.kind==='cast'?'cast':e.kind==='impact'?'impact':e.kind==='external'?'external':'unclassified',e.key,e.status??(e.done?'done':'pending'),{stage:e.stage??null,rank:e.rank??null,aoe:e.aoe??null}));
  const resources=(seq?.logs??[]).map((e,i)=>record('resource',e,i,resourceKinds[e.kind]??'state-transition',e.detail?.action??null,null,{balance:number(e.balance),ammo:number(e.ammo),cost:number(e.detail?.cost)}));
  const outgoing=(r?.rows??[]).map((e,i)=>({...record('outgoing',e,i,['physical','magic','true'].includes(e.kind)?'damage':e.kind==='heal'?'healing-potential':e.kind==='shield'?'shield-potential':'unclassified',e.name,null,{raw:number(e.raw),damage:number(e.damage),effective:number(e.effective),targetHP:number(e.hp)}),packetClass:e.name==='Basic attack'?'basic-attack-packet':e.kind==='heal'?'healing-potential':'damage-or-other-packet',raw:number(e.raw),damage:number(e.damage),effective:number(e.effective)}));
  const incoming=(r?.defense?.ledger??[]).map((e,i)=>record('defense',e,i,e.kind==='incoming'&&e.name==='Cauterize'?'deferred-damage':defenseKinds[e.kind]??'unclassified',e.name??e.source,null,{raw:number(e.raw),postResist:number(e.postResist),damage:number(e.damage),hpLoss:number(e.loss),value:number(e.value),overheal:number(e.overheal),duration:number(e.duration),deferredStored:number(e.stored),hp:number(e.hp),shield:number(e.shield),maxHP:number(e.max),cleared:number(e.cleared),pendingHeal:number(e.pendingHeal),gain:number(e.gain)}));
  // Native dispatch trace distinguishes real attacks from damage packets, including special attack models. Older exports have no native trace.
  const native=(r?.traceEvents??[]).map(e=>({...e,stream:'engine',category:e.kind==='packet'?(e.values.damageKind==='heal'?'healing-potential':e.values.damageKind==='shield'?'shield-potential':e.values.ability?'ability-packet':e.values.origin??'damage-packet'):e.kind,rawEvent:e}));
  const packets=new Map(native.filter(e=>e.kind==='packet').map(e=>[e.values.rowIndex,e]));
  const dispatches=new Map(native.filter(e=>e.kind==='schedule-dispatch').map(e=>[e.values.scheduleIndex,e]));
  const outcomes=new Map(native.filter(e=>e.kind==='schedule-result').map(e=>[e.values.scheduleIndex,e]));
  const logEvents=new Map(native.filter(e=>e.kind==='resource-log').map(e=>[e.values.resourceIndex,e]));
  const nativeActions=new Map(native.filter(e=>e.kind==='schedule-dispatch'||e.kind==='real-auto'||e.kind==='deferred-dispatch'||e.kind==='persistent-tick'||e.kind==='stack-proc'||e.kind==='cast-attempt'||e.kind==='periodic-dispatch').map(e=>[e.actionId,e]));
  const actions=[...nativeActions.values()].map(e=>({id:e.actionId,eventId:e.id,kind:e.kind,source:e.source,time:number(e.t),...e.values}));
  for(const e of schedule){const d=dispatches.get(e.index),o=outcomes.get(e.index),parent=nativeActions.get(d?.values.castDispatchId);e.dispatchId=d?.actionId??null;e.nativeEventId=d?.id??null;e.parentDispatchId=parent?.actionId??null;e.executionStatus=o?.values.status??null;e.executionReason=o?.values.reason??null;e.ccEventIds=o?.values.ccEventIds??null;}
  for(const e of resources){const v=logEvents.get(e.index);e.nativeEventId=v?.id??null;e.dispatchId=nativeActions.has(v?.actionId)?v.actionId:null;}
  const defenseEvents=new Map(native.filter(e=>e.kind==='defense-log').map(e=>[e.values.defenseIndex,e]));
  const defenseDispatches=native.filter(e=>e.kind==='defense-dispatch').map(e=>({eventId:e.id,id:e.values.dispatchId,origin:e.source,time:number(e.t),...e.values}));
  for(const e of incoming){const v=defenseEvents.get(e.index);e.nativeEventId=v?.id??null;e.dispatchId=v?.values.defenseDispatchId??v?.actionId??null;e.packetId=v?.values.packetId??null;e.causeDefenseEventId=v?.values.causeDefenseEventId??null;e.grantEventId=v?.values.grantEventId??null;e.shieldAbsorptions=v?.values.shieldAbsorptions??null;e.lightStateEventId=v?.values.lightStateEventId??null;e.lightBonus=number(v?.values.lightBonus);}
  const deferredRuns=new Map(native.filter(e=>e.kind==='deferred-dispatch').map(e=>[e.actionId,e]));
  const deferredCancels=new Map(native.filter(e=>e.kind==='deferred-cancel').map(e=>[e.values.dispatchId,e]));
  const deferred=native.filter(e=>e.kind==='deferred-enqueue').map(e=>{const d=deferredRuns.get(e.values.dispatchId),c=deferredCancels.get(e.values.dispatchId);return {id:e.values.dispatchId,source:e.source,enqueueEventId:e.id,scheduledTime:number(e.values.due),parentDispatchId:nativeActions.has(e.values.parentDispatchId)?e.values.parentDispatchId:null,executionEventId:d?.id??null,executionTime:number(d?.t),status:d?'executed':c?'cancelled':'not-executed',cancelEventId:c?.id??null,cancelReason:c?.values.reason??null,contributionPacketIds:e.values.contributionPacketIds??null};});
  const persistentById=new Map();
  for(const e of native){const v=e.values??{};if(e.kind==='persistent-application'){if(!persistentById.has(v.id))persistentById.set(v.id,{id:v.id,source:e.source,applications:[],ticks:[],endEventId:null,status:'not-closed'});persistentById.get(v.id).applications.push({eventId:e.id,operation:v.operation,previousApplicationEventId:v.previousApplicationEventId??null,parentDispatchId:nativeActions.has(e.actionId)?e.actionId:null,time:number(e.t),nextTick:number(v.nextTick),expiresAt:number(v.expiresAt)});}else if(e.kind==='persistent-tick'){const p=persistentById.get(v.effectId);if(p)p.ticks.push({dispatchId:e.actionId,eventId:e.id,applicationEventId:v.applicationEventId,time:number(e.t),scheduledTime:number(v.due)});}else if(e.kind==='persistent-end'){const p=persistentById.get(v.effectId);if(p){p.endEventId=e.id;p.status='schedule-exhausted';}}}
  const persistent=[...persistentById.values()];
  const stackTransitions=native.filter(e=>e.kind==='stack-transition').map(e=>({eventId:e.id,source:e.source,time:number(e.t),dispatchId:nativeActions.has(e.actionId)?e.actionId:null,...e.values}));
  const stackIds=new Set(stackTransitions.map(e=>e.eventId));
  const stackProcs=native.filter(e=>e.kind==='stack-proc').map(e=>({eventId:e.id,source:e.source,dispatchId:e.actionId,time:number(e.t),triggerDispatchId:nativeActions.has(e.values.triggerDispatchId)?e.values.triggerDispatchId:null,contributionEventIds:e.values.contributionEventIds.filter(id=>stackIds.has(id))}));
  // A refresh is not a new burn. Application attribution is the current scheduling state, not a claim about every contributor.
  for(const e of outgoing){const v=packets.get(e.index);e.packetId=v?.id??null;e.dispatchId=v?.actionId??null;e.nativeCategory=v?.category??null;e.statSample=v?.values.resolution?.statSample??null;}
  const attemptTrace=new Map(native.filter(e=>e.kind==='manual-aa-attempt').map(e=>[e.values.requestId,e]));
  const attempts=(r?.manualAttacks??[]).map(e=>({...e,stream:'manual-aa',category:'attack-attempt',nativeEventId:attemptTrace.get(e.id)?.id??null,ccEventIds:attemptTrace.get(e.id)?.values.ccEventIds??null,rawEvent:e}));
  return {schema:3,causalityVersion:11,causalityScope:'native scheduler, casts, auto and periodic execution, selected effect and stack ancestry, defense links and pre-hit resolution stat samples; samples are not raw-formula input provenance; Darius Hemorrhage, Brand Blaze and Twitch Venom Cask / Deadly Venom application ancestry recorded; Master Yi Double Strike modeled counter and proc ancestry recorded; other champion periodic and proc sub-effects incomplete',actions,defenseDispatches,deferred,persistent,stackTransitions,stackProcs,grain:'separate source streams; native engine dispatch order is authoritative within its stream, no cross-stream additive event count',traceAvailable:Array.isArray(r?.traceEvents),native,attempts,termination:r?.end?{time:r.end.time,targetKilled:r.killTime!=null,playerDied:r.defense?.deathTime!=null}:null,schedule,resources,outgoing,incoming};}


// Validate recorded row identities, without inventing missing provenance for legacy exports.
function auditCombatLedger(run){
 const rawTrace=run?.result?.traceEvents,current=run?.result?.status==='partial'&&run.result.options?.traceEvents===true;
 const fail=errors=>({status:'FAIL',traceAvailable:Array.isArray(rawTrace),counts:{},errors});
 if(rawTrace!==undefined&&!Array.isArray(rawTrace))return fail(['invalid trace container']);
 if(rawTrace?.some(e=>!e||typeof e.id!=='string'||!e.id||typeof e.kind!=='string'||!e.kind||!e.values||typeof e.values!=='object'||Array.isArray(e.values)||(current&&(!Number.isFinite(e.t)||(e.actionId!==null&&typeof e.actionId!=='string')))))return fail(['invalid native event structure']);
 let l;try{l=projectCombatLedger(run);}catch(e){return fail(['invalid ledger structure: '+e.message]);}
 const errors=[],counts={},native=new Map(),index=new Map();
 const actionKinds=new Set(['schedule-dispatch','real-auto','deferred-dispatch','persistent-tick','stack-proc','cast-attempt','periodic-dispatch','defense-dispatch']);
 const seenDispatch=new Set();for(const e of l.native.filter(e=>actionKinds.has(e.kind))){const id=e.kind==='defense-dispatch'?e.values.dispatchId:e.actionId;if(typeof id!=='string'||!id||seenDispatch.has(id))errors.push('invalid or duplicate dispatch '+id);seenDispatch.add(id);}
 for(const e of l.native){if(native.has(e.id))errors.push('duplicate native ID '+e.id);native.set(e.id,e);}
 for(const [stream,rows,kind,key,idKey] of [['outgoing',l.outgoing,'packet','rowIndex','packetId'],['incoming',l.incoming,'defense-log','defenseIndex','nativeEventId'],['schedule',l.schedule,'schedule-dispatch','scheduleIndex','nativeEventId'],['resources',l.resources,'resource-log','resourceIndex','nativeEventId']]){
  index.clear();for(const e of l.native.filter(v=>v.kind===kind)){const i=e.values[key];if(!Number.isInteger(i)||i<0||i>=rows.length)errors.push('invalid '+stream+' index '+i);if(index.has(i))errors.push('duplicate '+stream+' index '+i);index.set(i,e.id);}
  let linked=0;for(const row of rows){const id=row[idKey];if(id==null)continue;linked++;if(index.get(row.index)!==id||native.get(id)?.kind!==kind)errors.push('invalid '+stream+' binding '+row.index);}
  counts[stream]={total:rows.length,linked,unlinked:rows.length-linked};
  // Check the duplicated native payload against its actual source row, not just its index.
  for(const row of rows){const e=native.get(row[idKey]);if(!e)continue;const v=e.values,raw=row.rawEvent;
   if(stream==='outgoing'&&(e.source!==raw.name||e.t!==raw.t||v.damageKind!==raw.kind||v.raw!==raw.raw||v.damage!==raw.damage||v.effective!==raw.effective))errors.push('packet payload mismatch '+row.index);
   if(stream==='incoming'&&(e.source!==raw.name||e.t!==raw.t||v.defenseKind!==raw.kind))errors.push('defense payload mismatch '+row.index);
   if(stream==='resources'&&(v.logKind!==raw.kind||v.action!==(raw.detail?.action??null)))errors.push('resource payload mismatch '+row.index);
   if(stream==='schedule'&&v.eventKind!==raw.kind)errors.push('schedule payload mismatch '+row.index);
  }
 }
 const dispatchIds=new Set([...l.actions,...l.defenseDispatches].map(e=>e.id));
 for(const e of [...l.outgoing,...l.incoming,...l.schedule,...l.resources])if(e.dispatchId!=null&&!dispatchIds.has(e.dispatchId))errors.push('unknown dispatch '+e.dispatchId);
 // Audit explicit raw causal references before projection can discard a dangling ID.
 const positions=new Map(l.native.map((e,i)=>[e.id,i]));let causalLinks=0;
 const ref=(e,id,kind,predicate=()=>true)=>{if(id==null)return;causalLinks++;const target=native.get(id);if(!target||target.kind!==kind||positions.get(id)>=positions.get(e.id)||!predicate(target))errors.push('invalid causal '+e.id+' -> '+id+' ('+kind+')');};
 const dispatchRefs=new Map([...l.actions,...l.defenseDispatches].map(e=>[e.id,e.eventId]));
 for(const e of l.native){const v=e.values??{};
  for(const key of ['parentDispatchId','castDispatchId','triggerDispatchId'])if(v[key]!=null){causalLinks++;const id=dispatchRefs.get(v[key]);if(!id||positions.get(id)>=positions.get(e.id))errors.push('invalid causal dispatch '+e.id+' -> '+v[key]);}
  ref(e,v.causePacketId,'packet');ref(e,v.packetId,'packet');ref(e,v.causeDefenseEventId,'defense-log');ref(e,v.grantEventId,'defense-log',x=>x.values.defenseKind==='shield');ref(e,v.lightStateEventId,'stack-transition',x=>x.values.stateKey==='light');
  ref(e,v.previousStateEventId,'stack-transition',x=>x.values.stateKey===v.stateKey&&x.values.after===v.before);
  ref(e,v.previousApplicationEventId,'persistent-application',x=>x.values.id===v.id);
  if(e.kind!=='persistent-application')ref(e,v.applicationEventId,'persistent-application',x=>x.values.id===v.effectId);
  if(e.kind!=='deferred-enqueue')ref(e,v.scheduleEventId,'deferred-enqueue',x=>x.values.dispatchId===(v.dispatchId??e.actionId));
  for(const id of v.contributionPacketIds??[])ref(e,id,'packet');for(const id of v.contributionEventIds??[])ref(e,id,'stack-transition');
  for(const id of v.ccEventIds??[])ref(e,id,'defense-log',x=>x.values.defenseKind==='cc');for(const x of v.shieldAbsorptions??[])ref(e,x.grantEventId,'defense-log',y=>y.values.defenseKind==='shield');
  const state=v.resolution?.statSample?.stateEventIds??{};for(const [key,id] of Object.entries(state))ref(e,id,'stack-transition',x=>x.values.stateKey===key);
 }
 // A complete current run must not silently lose recorded rows or terminal outcomes.
 const complete=l.traceAvailable&&run?.result?.status==='partial';
 if(run?.result?.status==='partial'&&run.result.options?.traceEvents===true&&!l.traceAvailable)errors.push('requested trace absent');
 const outcomes=new Map(),requests=new Map(),scheduled=new Map(l.native.filter(e=>e.kind==='schedule-dispatch').map(e=>[e.values.scheduleIndex,e]));
 for(const e of l.native){const v=e.values??{};if(e.kind==='schedule-result'){const d=scheduled.get(v.scheduleIndex);if(outcomes.has(v.scheduleIndex)||!d||d.actionId!==e.actionId||positions.get(d.id)>=positions.get(e.id)||!['executed','skipped'].includes(v.status))errors.push('invalid schedule outcome '+e.id);outcomes.set(v.scheduleIndex,e);}if(e.kind==='manual-aa-attempt'){if(requests.has(v.requestId)||!['executed','blocked'].includes(v.status))errors.push('invalid manual attempt '+e.id);requests.set(v.requestId,e);}}
 const attemptsById=new Map();for(const a of l.attempts){if(attemptsById.has(a.id))errors.push('duplicate manual request '+a.id);attemptsById.set(a.id,a);const e=requests.get(a.id);if(e&&(e.values.status!==a.status||e.values.reason!==a.reason))errors.push('manual outcome mismatch '+a.id);if(complete&&['executed','blocked'].includes(a.status)&&!e)errors.push('missing manual outcome '+a.id);}
 for(const id of requests.keys())if(!attemptsById.has(id))errors.push('unknown manual request '+id);
 if(complete){for(const stream of ['outgoing','incoming','resources'])if(counts[stream].unlinked)errors.push('missing native '+stream+' rows');for(const i of scheduled.keys())if(!outcomes.has(i))errors.push('missing schedule outcome '+i);}
 return {causalLinks,outcomeAudit:{scheduleDispatched:scheduled.size,scheduleOutcomes:outcomes.size,manualRecorded:requests.size,manualRequested:l.attempts.length},status:errors.length?'FAIL':l.traceAvailable?'RECORDED':'LEGACY_UNTRACED',traceAvailable:l.traceAvailable,counts,errors};
}
