"""Isolated timing model for explicit scenario inputs."""
from copy import deepcopy
from dataclasses import replace
from fractions import Fraction
from functools import wraps
from math import ceil
from .combat import Combat, checkpoint, restore
from .mechanics import nonnegative, UnsupportedMechanic

# Scenario policies; forced motion and cast-specific exceptions are not simulated.
ATTACK_DISABLED=frozenset(("hard","stun","airborne","polymorph","disarm"))
CAST_DISABLED=frozenset(("hard","stun","airborne","polymorph","silence"))
CHANNEL_INTERRUPTS=CAST_DISABLED
CONTROL_KINDS=ATTACK_DISABLED|CAST_DISABLED|frozenset(("root","blind","attack_speed_slow","movement_slow"))
TENACITY_ELIGIBLE=CONTROL_KINDS-frozenset(("hard","airborne"))

def transaction(method):
    @wraps(method)
    def run(self,*args,**kwargs):
        self._c.validate_state()
        saved=checkpoint(self._c)
        old=(self._progress,self._pending,dict(self._dist),dict(self._controls),dict(self._heals),dict(self._zones),dict(self._dots))
        try:
            return method(self,*args,**kwargs)
        except Exception:
            restore(self._c,saved)
            self._progress,self._pending,self._dist,self._controls,self._heals,self._zones,self._dots=old
            raise
    return run

class TimedCombat:
    def __init__(self, combat, *, distances, windup=.3, reach=175):
        if not isinstance(combat,Combat) or combat.yi.now or combat.trace:
            raise ValueError("fresh combat required")
        nonnegative(windup,"windup")
        nonnegative(reach,"reach")
        combat.validate_state()
        if not isinstance(distances,dict) or not 0<windup<=1 or set(distances)!=set(combat.targets):
            raise ValueError("windup or distances")
        for value in distances.values():
            nonnegative(value,"distance")
        self._c=deepcopy(combat)
        self._dist=dict(distances)
        self._windup=Fraction(str(windup))
        self._reach=reach
        self._progress=Fraction(1)
        self._pending=None
        self._controls={}
        self._heals={}
        self._zones={}
        self._dots={}

    def _active(self,kind):
        entry=self._controls.get(kind)
        return entry if entry is not None and entry[0]>self._c.yi.now else None

    def _any_active(self,kinds):
        return any(self._active(k) for k in kinds)

    def _slow_multiplier(self,kind):
        entry=self._active(kind)
        return 1-entry[1] if entry and not self._c.yi.r_active else 1

    @transaction
    def control(self,kind,duration,reduction=None):
        c=self._c
        c._alive()
        if kind not in CONTROL_KINDS or type(duration) is not int or duration<=0:
            raise ValueError("control configuration")
        if c.yi.untargetable:
            raise UnsupportedMechanic("control application during Q not established")
        if kind.endswith("_slow"):
            nonnegative(reduction,"slow reduction")
            if reduction>=1: raise ValueError("slow reduction must be below one")
        elif reduction is not None:
            raise ValueError("reduction only for slows")
        if c.self_target is not None and c.self_target.control_protected(c.yi.now):
            c.trace.append({"time_ms":c.yi.now,"kind":"control_prevented","control":kind,
                            "reason":"magic_control_shield","status":"scenario_model"})
            return
        if self._active(kind):
            raise ValueError("overlapping same-kind control not modeled")
        original=duration
        if kind in TENACITY_ELIGIBLE:
            # Duration is snapshotted on application, not dynamically rescaled.
            duration=max(1,ceil(duration*(1-c.tenacity(c.yi.now))-1e-9))
        self._controls[kind]=(c.yi.now+duration,reduction)
        c.trace.append({"time_ms":c.yi.now,"kind":"control_start","control":kind,
                        "expires":c.yi.now+duration,"reduction":reduction,"original_duration":original,"effective_duration":duration,"status":"scenario_model"})
        if kind in ATTACK_DISABLED:
            self._cancel("hard_control" if kind=="hard" else kind)
        if kind in CHANNEL_INTERRUPTS:
            c.interrupt_w()

    @transaction
    def grant_ally_hit(self,*args,**kwargs):
        return self._c.grant_ally_hit(*args,**kwargs)

    @transaction
    def grant_resistance_debuff(self,*args,**kwargs):
        return self._c.grant_resistance_debuff(*args,**kwargs)

    @transaction
    def grant_buff(self,name,kind,amount,duration):
        if isinstance(name,str) and name.startswith("zone:"):
            raise ValueError("reserved zone buff prefix")
        self._c.grant_buff(name,kind,amount,duration)
        self.effective_reach()

    def _sync_zone(self,name):
        c=self._c
        expires,kind,amount,radius,distance=self._zones[name]
        key="zone:"+name
        inside=distance<=radius
        active=key in c._buffs
        if inside and not active:
            c.grant_buff(key,kind,amount,expires-c.yi.now)
            self.effective_reach()
        elif active and not inside:
            del c._buffs[key]
            c.trace.append({"time_ms":c.yi.now,"kind":"zone_buff_removed","name":name,"status":"scenario_model"})
        if inside!=active:
            c.trace.append({"time_ms":c.yi.now,"kind":"zone_enter" if inside else "zone_exit","name":name,"status":"scenario_model"})

    @transaction
    def grant_zone(self,name,kind,amount,duration,radius,distance):
        c=self._c
        c._alive()
        if not c.policy.extended_yi:
            raise UnsupportedMechanic("zone requires extended profile")
        if not isinstance(name,str) or not name or name in self._zones or kind not in ("ad","ap","attack_speed","movement_speed","damage_amp","attack_range","tenacity") or type(duration) is not int or duration<=0:
            raise ValueError("zone configuration")
        nonnegative(amount,"zone buff amount")
        if kind=="tenacity" and amount>1:
            raise ValueError("zone tenacity fraction")
        nonnegative(radius,"zone radius")
        nonnegative(distance,"zone distance")
        self._zones[name]=(c.yi.now+duration,kind,amount,radius,distance)
        c.trace.append({"time_ms":c.yi.now,"kind":"zone_start","name":name,"expires":c.yi.now+duration,"status":"scenario_model"})
        self._sync_zone(name)

    @transaction
    def zone_distance(self,name,distance):
        self._c._alive()
        if not isinstance(name,str) or name not in self._zones:
            raise ValueError("unknown active zone")
        nonnegative(distance,"zone distance")
        self._zones[name]=(*self._zones[name][:4],distance)
        self._sync_zone(name)

    @transaction
    def ally_heal(self,amount,**kwargs):
        return self._c.ally_heal(amount,**kwargs)

    @transaction
    def periodic_heal(self,name,amount,interval,ticks):
        c=self._c
        c._alive()
        if c.self_target is None or not isinstance(name,str) or not name or name in self._heals:
            raise ValueError("periodic heal recipient or identity")
        nonnegative(amount,"periodic heal amount")
        if type(interval) is not int or interval<=0 or type(ticks) is not int or not 1<=ticks<=1000:
            raise ValueError("periodic heal interval or tick count")
        self._heals[name]=(c.yi.now+interval,interval,ticks,amount)
        c.trace.append({"time_ms":c.yi.now,"kind":"periodic_heal_start","name":name,"interval":interval,"ticks":ticks,"status":"scenario_model"})

    @transaction
    def periodic_damage(self,name,target,packet,interval,ticks):
        c=self._c
        c._alive()
        from .combat import Damage
        if not isinstance(name,str) or not name or name in self._dots or not isinstance(packet,Damage):
            raise ValueError("periodic damage identity or packet")
        if target is None:
            if c.self_target is None: raise ValueError("Yi health state required")
        else:
            c._target(target)
        if type(interval) is not int or interval<=0 or type(ticks) is not int or not 1<=ticks<=1000:
            raise ValueError("periodic damage interval or ticks")
        self._dots[name]=(c.yi.now+interval,interval,ticks,target,packet)
        c.trace.append({"time_ms":c.yi.now,"kind":"periodic_damage_start","name":name,"target":target,"ticks":ticks,"interval":interval,"status":"scenario_model"})

    def _cancel_defeated_dots(self,end):
        c=self._c
        for name,entry in sorted(self._dots.items()):
            target=entry[3]
            recipient=c.self_target if target is None else c.targets[target]
            if recipient.hp<=0 or (c.self_target is not None and c.self_target.hp<=0):
                del self._dots[name]
                c.trace.append({"time_ms":end,"kind":"periodic_damage_cancel","name":name,"reason":"defeated","status":"scenario_model"})

    def _resolve_periodic_damage(self,end):
        c=self._c
        for name,(due,interval,left,target,packet) in sorted(self._dots.items()):
            recipient=c.self_target if target is None else c.targets[target]
            if recipient.hp<=0 or (c.self_target is not None and c.self_target.hp<=0 and target is not None):
                del self._dots[name]
                c.trace.append({"time_ms":end,"kind":"periodic_damage_cancel","name":name,"reason":"defeated","status":"scenario_model"})
                continue
            if due!=end: continue
            if target is None:
                # Persistent damage during Q is deliberately unsupported.
                c.incoming(packet,origin="periodic",targeting="persistent",hit_kind="ability")
            else:
                c.periodic_hit(target,packet,name)
            if left==1:
                del self._dots[name]
            else:
                self._dots[name]=(due+interval,interval,left-1,target,packet)
            if c.self_target is not None and c.self_target.hp<=0:
                self._cancel("defeated")
        self._cancel_defeated_dots(end)

    def _resolve_periodic_heals(self,end):
        c=self._c
        for name,(due,interval,left,amount) in sorted(self._heals.items()):
            if c.self_target.hp<=0:
                del self._heals[name]
                c.trace.append({"time_ms":end,"kind":"periodic_heal_cancel","name":name,"reason":"defeated","status":"scenario_model"})
                continue
            if due!=end: continue
            c.ally_heal(amount,source="ally_periodic:"+name)
            if left==1:
                del self._heals[name]
            else:
                self._heals[name]=(due+interval,interval,left-1,amount)

    @transaction
    def cleanse(self,kinds):
        c=self._c
        c._alive()
        allowed=CONTROL_KINDS-frozenset(("airborne",))
        if not isinstance(kinds,list) or not kinds or any(not isinstance(k,str) or k not in allowed for k in kinds) or len(set(kinds))!=len(kinds):
            raise ValueError("explicit supported cleanse kinds required")
        removed=sorted(k for k in kinds if self._active(k))
        for k in removed: del self._controls[k]
        c.trace.append({"time_ms":c.yi.now,"kind":"ally_cleanse","removed":removed,"status":"scenario_model"})

    def snapshot(self):
        return deepcopy({"summary":self._c.summary(),"trace":self._c.trace,
                         "progress":float(self._progress),"pending":self._pending,
                         "ready":self._progress>=1,"cooldowns":self._c.yi.ready_at,
                         "attackable_targets":self.attackable_targets(),
                         "controls":{k:{"expires":v[0],"reduction":v[1]} for k,v in self._controls.items() if self._active(k)},
                         "attack_speed_multiplier":self._slow_multiplier("attack_speed_slow"),
                         "movement_speed_multiplier":self._slow_multiplier("movement_slow"),
                         "movement_locked":self._any_active(("root","hard","stun","airborne")),
                         "control_protected":bool(self._c.self_target and self._c.self_target.control_protected(self._c.yi.now)),
                         "ally_buffs":self._c.buff_snapshot(),
                         "ally_hits":{k:{"expires":v[0],"trigger":v[1],"charges":v[3]} for k,v in sorted(self._c._ally_hits.items())},
                         "target_resistances":{k:{"armor":v.reduced_resistance("armor",self._c.yi.now),"mr":v.reduced_resistance("mr",self._c.yi.now)} for k,v in self._c.targets.items()},
                         "yi_resistances":{k:self._c.self_target.reduced_resistance(k,self._c.yi.now) for k in ("armor","mr")} if self._c.self_target else None,
                         "stack_marks":{k:{name:{"expires":v[0],"threshold":v[1],"count":v[2],"trigger":v[3]} for name,v in sorted(target.stack_marks.items())} for k,target in self._c.targets.items()},
                         "effective_attack_speed":self._c.effective_attack_speed()*self._slow_multiplier("attack_speed_slow"),
                         "ally_movement_bonus":self._c._bonus("movement_speed",self._c.yi.now),
                         "effective_reach":self.effective_reach(),"tenacity":self._c.tenacity(self._c.yi.now),
                         "periodic_heals":{k:{"next":v[0],"interval":v[1],"remaining":v[2],"amount":v[3]} for k,v in sorted(self._heals.items())},
                         "zones":{k:{"expires":v[0],"kind":v[1],"amount":v[2],"radius":v[3],"distance":v[4],"inside":v[4]<=v[3]} for k,v in sorted(self._zones.items())},
                         "periodic_damage":{k:{"next":v[0],"interval":v[1],"remaining":v[2],"target":v[3]} for k,v in sorted(self._dots.items())}})

    def effective_reach(self):
        return nonnegative(self._reach+self._c._bonus("attack_range",self._c.yi.now),"effective reach")

    def attackable_targets(self):
        c=self._c
        if self._any_active(ATTACK_DISABLED) or self._progress<1 or self._pending or c.yi.channeling or c.yi.untargetable or (c.self_target is not None and c.self_target.hp<=0):
            return []
        return sorted(k for k,target in c.targets.items() if target.hp>0 and self._dist[k]<=self.effective_reach() and not target.defense("untargetable",c.yi.now))

    @transaction
    def start(self,target,*,crit=False,secondary_crit=False,retarget=None):
        c=self._c
        c._alive()
        c._target(target)
        if c.targets[target].defense("untargetable",c.yi.now):
            raise ValueError("untargetable attack target")
        if type(crit) is not bool or type(secondary_crit) is not bool:
            raise ValueError("crit flags")
        if self._any_active(ATTACK_DISABLED) or self._progress<1 or self._pending or self._dist[target]>self.effective_reach():
            raise ValueError("not ready or out of range")
        if c.yi.channeling or c.yi.untargetable:
            raise UnsupportedMechanic("Q/W active")
        if retarget is not None and (not isinstance(retarget,str) or retarget not in c.targets or retarget==target):
            raise ValueError("invalid retarget candidate")
        self._progress=Fraction(0)
        self._pending=(target,crit,secondary_crit,retarget)
        c.trace.append({"time_ms":c.yi.now,"kind":"windup_start","target":target})

    def _cancel(self,reason):
        if self._pending:
            self._pending=None
            self._progress=Fraction(1)
            self._c.trace.append({"time_ms":self._c.yi.now,"kind":"windup_cancel","reason":reason})
            return True
        return False

    @transaction
    def cancel(self):
        return self._cancel("explicit")

    @transaction
    def distance(self,target,value):
        self._c._target(target)
        nonnegative(value,"distance")
        self._dist[target]=value

    @transaction
    def speed(self,value):
        self._c.policy=replace(self._c.policy,attack_speed=value)

    @transaction
    def cast(self,slot,**kwargs):
        c=self._c
        if self._any_active(CAST_DISABLED):
            raise UnsupportedMechanic("casting disabled by control")
        if slot=="Q" and self._active("root"):
            raise UnsupportedMechanic("Q mobility under root not modeled")
        c.cast(slot,**kwargs)
        reset=(slot=="E" and c.policy.documented_yi) or (slot=="W" and (c.policy.w_attack_reset or c.policy.extended_yi))
        if reset or slot in ("Q","W"):
            self._cancel("cast")
        if reset:
            self._progress=Fraction(1)

    @transaction
    def interrupt_w(self):
        return self._c.interrupt_w()

    @transaction
    def incoming(self,packet,**kwargs):
        result=self._c.incoming(packet,**kwargs)
        if self._c.self_target is not None and self._c.self_target.hp<=0:
            self._cancel("defeated")
            self._resolve_periodic_heals(self._c.yi.now)
            self._resolve_periodic_damage(self._c.yi.now)
        return result

    @transaction
    def grant_timed_shield(self,*args,**kwargs):
        return self._c.grant_timed_shield(*args,**kwargs)

    @transaction
    def grant_stack_mark(self,*args,**kwargs):
        return self._c.grant_stack_mark(*args,**kwargs)

    @transaction
    def grant_resistance_buff(self,*args,**kwargs):
        return self._c.grant_resistance_buff(*args,**kwargs)

    @transaction
    def grant_spell_shield(self,*args,**kwargs):
        return self._c.grant_spell_shield(*args,**kwargs)

    @transaction
    def grant_directional(self,*args,**kwargs):
        return self._c.grant_directional(*args,**kwargs)

    @transaction
    def directional_side(self,*args,**kwargs):
        return self._c.directional_side(*args,**kwargs)

    @transaction
    def grant_retaliation(self,*args,**kwargs):
        return self._c.grant_retaliation(*args,**kwargs)

    @transaction
    def grant_defense(self,*args,**kwargs):
        return self._c.grant_defense(*args,**kwargs)

    @transaction
    def grant_attack_guard(self,*args,**kwargs):
        return self._c.grant_attack_guard(*args,**kwargs)

    @transaction
    def takedown(self):
        self._c.takedown()

    @transaction
    def advance(self,time_ms):
        c=self._c
        if type(time_ms) is not int or time_ms<c.yi.now:
            raise ValueError("time")
        while c.yi.now<time_ms:
            now=c.yi.now
            rate=Fraction(str(c.effective_attack_speed()))*Fraction(str(self._slow_multiplier("attack_speed_slow")))/1000
            end=min(time_ms,c.yi.r_until) if c.yi.r_active and not (c.yi.channeling and c.yi.w_pause_effects) else time_ms
            if c.yi.channeling and c.yi.w_pause_effects:
                end=min(end,c.yi.w_until)
            expiry=[v[0] for v in self._controls.values() if v[0]>now]+[v[0] for v in c._buffs.values() if v[0]>now]+[v[0] for v in c._ally_hits.values() if v[0]>now]+[v[0] for v in self._zones.values() if v[0]>now]
            if expiry: end=min(end,min(expiry))
            if self._heals: end=min(end,min(v[0] for v in self._heals.values()))
            if self._dots:
                end=min(end,min(v[0] for v in self._dots.values()))
                if c.yi.untargetable: end=min(end,c.yi.q_until)
            if self._pending:
                end=min(end,now+max(1,ceil((self._windup-self._progress)/rate)))
            old_progress=self._progress
            if old_progress<1:
                end=min(end,now+max(1,ceil((1-old_progress)/rate)))
            self._progress=min(Fraction(1),old_progress+(end-now)*rate)
            c.advance(end)
            for kind in sorted(k for k,v in self._controls.items() if v[0]<=end):
                del self._controls[kind]
                c.trace.append({"time_ms":end,"kind":"control_expire","control":kind,"status":"scenario_model"})
            for name in sorted(k for k,v in self._zones.items() if v[0]<=end):
                del self._zones[name]
                c.trace.append({"time_ms":end,"kind":"zone_expire","name":name,"status":"scenario_model"})
            if self._dots: self._resolve_periodic_damage(end)
            if self._heals: self._resolve_periodic_heals(end)
            if self._pending and self._progress>=self._windup:
                target,crit,secondary,retarget=self._pending
                if c.targets[target].hp<=0 or self._dist[target]>self.effective_reach() or c.targets[target].defense("untargetable",end):
                    self._cancel("target_unavailable")
                else:
                    self._pending=None
                    c.next_attack=end
                    # Explicit secondary candidate is eligible only within modeled attack reach.
                    if retarget is not None and self._dist[retarget]>self.effective_reach():
                        retarget=None
                    c.auto(target,crit_primary=crit,crit_secondary=secondary,retarget=retarget,blind=bool(self._active("blind")))
                    if self._dots: self._cancel_defeated_dots(end)
                    if c.self_target is not None and c.self_target.hp<=0:
                        if self._heals: self._resolve_periodic_heals(end)
            if old_progress<1 and self._progress>=1 and self._pending is None:
                # Natural recovery only; cancelled windup has its own event.
                if not (c.trace and c.trace[-1].get("kind")=="windup_cancel" and c.trace[-1]["time_ms"]==end):
                    c.trace.append({"time_ms":end,"kind":"attack_cycle_ready"})
