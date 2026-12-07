// Run-local effect processing; mutable shared state is accessed through the supplied interface.
function createAdvancedEffects({state,advanced,has,rune,o,target,base,lv,trace,stormPacketRefs,a2,dyn,skyEligible,ownPct,dmg,heal,stats,emit,enqueueTrace,applyPersistent,tickPersistent,finishPersistent,runDeferred}){
 function r2Root(ev){return ev?.stage?(ev.stage.parent?.id??ev.stage.id):null;}
 function r2Direct(name,ability){return ability||name==='Basic attack';}
 function r2Packet(name,ability,eff,val,packetId){if(!advanced)return;const direct=r2Direct(name,ability);
  if(has('Stormsurge')&&direct&&state.hp>0&&state.t+1e-8>=a2.stormReady){a2.stormWindow=a2.stormWindow.filter(x=>state.t-x.t<=2.5+1e-8);const hit={t:state.t,v:eff};a2.stormWindow.push(hit);if(trace)stormPacketRefs.set(hit,packetId);if(a2.stormWindow.reduce((sum,x)=>sum+x.v,0)+1e-8>=target.hp*.25){a2.stormAt=state.t+2;a2.stormReady=state.t+25;state.stormTrace=enqueueTrace('Stormsurge',a2.stormAt,{contributionPacketIds:a2.stormWindow.map(x=>stormPacketRefs.get(x)).filter(Boolean)});a2.stormWindow=[];a2.stormTriggers++;}}
  if(rune('First Strike')&&o.firstInitiative&&direct&&state.t+1e-8>=a2.firstReady){a2.firstReady=state.t+lv(20,13);a2.firstEnd=state.t+3;a2.firstGold+=10;a2.firstTriggers++;}
  if(rune('First Strike')&&state.hp>0&&state.t<a2.firstEnd-1e-8&&name!=='First Strike · bonus'&&name!=='Collector · execute'){const bonus=.07*val;a2.firstGold+=bonus*(o.ranged?.45:.6);a2.firstBonus+=bonus;dmg('First Strike · bonus','true',bonus);}
  if(has('Kircheis Shard')&&direct&&state.hp>0&&state.t+1e-8>=a2.joltReady){a2.joltReady=state.t+25;dmg('Kircheis · Jolt','magic',40);}
 }
 function r2Death(){if(advanced&&state.hp<=0&&a2.stormAt!==null){a2.stormAt=null;a2.stormDeathGold+=25;if(state.stormTrace){emit('deferred-cancel','Stormsurge',{dispatchId:state.stormTrace.dispatchId,scheduleEventId:state.stormTrace.scheduleEventId,reason:'target-dead'});state.stormTrace=null;}}}
 function r2Ability(ev,landed){if(!advanced||!landed)return;
  const root=r2Root(ev);if(has('Spear of Shojin')&&dyn&&root!==null&&state.t+1e-8>=(a2.shojinLocks[root]??-1)){a2.shojin=Math.min(4,a2.shojin+1);a2.shojinEnd=state.t+6;a2.shojinLocks[root]=state.t+1;}
  if(has('Malignance')&&dyn&&ev?.stage?.slot==='R'&&root!==null&&!a2.fogRoots.includes(root)&&state.hp>0){a2.fogRoots.push(root);a2.fogEnd=state.t+3;if(a2.fogNext===null)a2.fogNext=state.t+1;state.fogTrace=applyPersistent(state.fogTrace,'Malignance',a2.fogNext,a2.fogEnd);}
 }
 function r2ChargeCast(){if(advanced&&rune('Fleet Footwork'))a2.fleet=Math.min(100,a2.fleet+o.fleetCastCharge);}
 function r2AutoStart(z){if(!advanced)return false;const sky=skyEligible&&has('Sundered Sky')&&state.t+1e-8>=a2.skyReady;if(sky){a2.skyReady=state.t+6;a2.skyProcs++;heal('Sundered Sky · heal potential',1.25*base.ad+.06*state.ownMax*(1-ownPct()/100));}
  const itemCharge=has('Rapid Firecannon')||has('Stormrazor')||has('Statikk Shiv');a2.itemArmed=itemCharge&&a2.energy>=100-1e-8;if(itemCharge){if(a2.itemArmed){a2.energy=0;a2.energyProcs++;}else a2.energy=Math.min(100,a2.energy+o.attackCharge+(has('Statikk Shiv')?7:0));}
  if(rune('Fleet Footwork')){if(a2.fleet>=100-1e-8){a2.fleet=0;a2.fleetProcs++;heal('Fleet · heal potential',lv(15,110)+.15*z.bad+.1*z.ap);if(dyn&&dyn.resource!=='none'){const before=dyn.refund;r4Gain(dyn,state.t,.08*(dyn.cap-dyn.balance),'refund','Fleet Footwork');a2.fleetRefund+=dyn.refund-before;}}else a2.fleet=Math.min(100,a2.fleet+o.attackCharge);}
  if(has('Kircheis Shard'))a2.joltReady=Math.max(state.t,a2.joltReady-1);return sky;
 }
 function r2AutoEnd(){if(!advanced)return;if(a2.itemArmed){if(has('Rapid Firecannon'))dmg('Firecannon · Energized','magic',80);if(has('Stormrazor'))dmg('Stormrazor · Energized','magic',100);a2.itemArmed=false;}if(has('Titanic Hydra')&&state.hp>0&&state.t+1e-8>=a2.hydraReady){a2.hydraReady=state.t+1.75;dmg('Titanic · Cleave','physical',(25+.03*Math.max(0,state.ownMax-base.hp))*(o.ranged?.75:1));}}
 function r2Tick(){if(!advanced)return;if(state.t>0){if(has('Rapid Firecannon')||has('Stormrazor')||has('Statikk Shiv'))a2.energy=Math.min(100,a2.energy+o.moveChargePerSec*.05);if(rune('Fleet Footwork'))a2.fleet=Math.min(100,a2.fleet+o.moveChargePerSec*.05);}if(state.t>=a2.shojinEnd-1e-8)a2.shojin=0;if(a2.stormAt!==null&&state.t+1e-8>=a2.stormAt){a2.stormAt=null;if(state.hp>0)runDeferred(state.stormTrace,'Stormsurge',()=>dmg('Stormsurge · Squall','magic',125+.1*stats().ap));state.stormTrace=null;}if(a2.fogNext!==null&&state.t+1e-8>=a2.fogNext){if(state.t<=a2.fogEnd+1e-8&&o.proximity&&state.hp>0)tickPersistent(state.fogTrace,'Malignance',a2.fogNext,()=>dmg('Malignance · Hatefog','magic',60+.05*stats().ap));a2.fogNext+=1;if(a2.fogNext>a2.fogEnd+1e-8){a2.fogNext=null;state.fogTrace=finishPersistent(state.fogTrace,'Malignance');}}}

 return {r2Packet,r2Death,r2Ability,r2ChargeCast,r2AutoStart,r2AutoEnd,r2Tick};
}
