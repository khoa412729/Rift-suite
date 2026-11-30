"""Isolated timing model for explicit scenario inputs."""
from copy import deepcopy
from dataclasses import replace
from fractions import Fraction
from functools import wraps
from math import ceil
from .combat import Combat, checkpoint, restore
from .mechanics import nonnegative, UnsupportedMechanic

def transaction(method):
    @wraps(method)
    def run(self,*args,**kwargs):
        self._c.validate_state()
        saved=checkpoint(self._c)
        old=(self._progress,self._pending,dict(self._dist))
        try:
            return method(self,*args,**kwargs)
        except Exception:
            restore(self._c,saved)
            self._progress,self._pending,self._dist=old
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

    def snapshot(self):
        return deepcopy({"summary":self._c.summary(),"trace":self._c.trace,
                         "progress":float(self._progress),"pending":self._pending,
                         "ready":self._progress>=1,"cooldowns":self._c.yi.ready_at,
                         "attackable_targets":self.attackable_targets()})

    def attackable_targets(self):
        c=self._c
        if self._progress<1 or self._pending or c.yi.channeling or c.yi.untargetable or (c.self_target is not None and c.self_target.hp<=0):
            return []
        return sorted(k for k,target in c.targets.items() if target.hp>0 and self._dist[k]<=self._reach)

    @transaction
    def start(self,target,*,crit=False,secondary_crit=False,retarget=None):
        c=self._c
        c._alive()
        c._target(target)
        if type(crit) is not bool or type(secondary_crit) is not bool:
            raise ValueError("crit flags")
        if self._progress<1 or self._pending or self._dist[target]>self._reach:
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
        return result

    @transaction
    def grant_timed_shield(self,*args,**kwargs):
        return self._c.grant_timed_shield(*args,**kwargs)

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
            rate=Fraction(str(c.effective_attack_speed()))/1000
            end=min(time_ms,c.yi.r_until) if c.yi.r_active and not (c.yi.channeling and c.yi.w_pause_effects) else time_ms
            if c.yi.channeling and c.yi.w_pause_effects:
                end=min(end,c.yi.w_until)
            if self._pending:
                end=min(end,now+max(1,ceil((self._windup-self._progress)/rate)))
            old_progress=self._progress
            if old_progress<1:
                end=min(end,now+max(1,ceil((1-old_progress)/rate)))
            self._progress=min(Fraction(1),old_progress+(end-now)*rate)
            c.advance(end)
            if self._pending and self._progress>=self._windup:
                target,crit,secondary,retarget=self._pending
                if c.targets[target].hp<=0 or self._dist[target]>self._reach:
                    self._cancel("target_unavailable")
                else:
                    self._pending=None
                    c.next_attack=end
                    # Explicit secondary candidate is eligible only within modeled attack reach.
                    if retarget is not None and self._dist[retarget]>self._reach:
                        retarget=None
                    c.auto(target,crit_primary=crit,crit_secondary=secondary,retarget=retarget)
            if old_progress<1 and self._progress>=1 and self._pending is None:
                # Natural recovery only; cancelled windup has its own event.
                if not (c.trace and c.trace[-1].get("kind")=="windup_cancel" and c.trace[-1]["time_ms"]==end):
                    c.trace.append({"time_ms":end,"kind":"attack_cycle_ready"})
