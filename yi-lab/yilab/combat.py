"""Scenario-level combat adapter. Explicit assumptions; not a live-game oracle."""
from copy import deepcopy
from dataclasses import dataclass, field, fields
from math import ceil, isfinite, prod
from functools import wraps
from .mechanics import (YiState, UnsupportedMechanic, finite, nonnegative, r_attack_speed_bonus,
                        Q_MARK_COUNT, W_CHANNEL_MS, W_TICK_MS, W_GUARD_MS, W_MAX_TICKS)

BUFF_KINDS = ("ad","ap","attack_speed","movement_speed","damage_amp","attack_range","tenacity")


def resistance_multiplier(resistance):
    r = finite(resistance, "resistance")
    return 100 / (100 + r) if r >= 0 else 2 - 100 / (100 - r)

@dataclass(frozen=True)
class Damage:
    physical: float = 0
    magic: float = 0
    true: float = 0
    def __post_init__(self):
        for kind in ("physical","magic","true"):
            nonnegative(getattr(self,kind),kind)

@dataclass(frozen=True)
class Modifiers:
    """Scenario parameters; order is a declared model, not verified game rules."""
    armor_pen_pct: float = 0
    armor_pen_flat: float = 0
    magic_pen_pct: float = 0
    magic_pen_flat: float = 0
    physical_multiplier: float = 1
    magic_multiplier: float = 1
    true_multiplier: float = 1
    def __post_init__(self):
        for name in self.__dataclass_fields__:
            nonnegative(getattr(self,name),name)
        if self.armor_pen_pct > 1 or self.magic_pen_pct > 1:
            raise ValueError("percent penetration exceeds 1")

def effective_resistance(base, percent, flat):
    # Penetration cannot push nonnegative resistance below zero in this policy.
    return max(0,base*(1-percent)-flat) if base >= 0 else base

def stack_modifiers(*mods):
    if any(not isinstance(m,Modifiers) for m in mods):
        raise ValueError("modifier type")
    return Modifiers(armor_pen_pct=1-prod(1-m.armor_pen_pct for m in mods),
                     armor_pen_flat=sum(m.armor_pen_flat for m in mods),
                     magic_pen_pct=1-prod(1-m.magic_pen_pct for m in mods),
                     magic_pen_flat=sum(m.magic_pen_flat for m in mods),
                     physical_multiplier=prod(m.physical_multiplier for m in mods),
                     magic_multiplier=prod(m.magic_multiplier for m in mods),
                     true_multiplier=prod(m.true_multiplier for m in mods))

@dataclass
class TimedShield:
    name: str
    amount: float
    expires: int
    kind: str = "all"
    blocks_control: bool = False
    def __post_init__(self):
        nonnegative(self.amount,"shield")
        if not isinstance(self.name,str) or not self.name or self.kind not in ("physical","magic","all") or type(self.expires) is not int or self.expires<0:
            raise ValueError("shield configuration")
        if type(self.blocks_control) is not bool or (self.blocks_control and self.kind!="magic"):
            raise ValueError("control shield must be magic")

@dataclass
class Target:
    max_hp: float
    armor: float = 0
    mr: float = 0
    hp: float | None = None
    shield: float = 0
    heal_multiplier: float = 1
    kind: str = "champion"
    timed_shields: list = field(default_factory=list,init=False)
    attack_guards: dict = field(default_factory=dict,init=False)
    defenses: dict = field(default_factory=dict,init=False)
    retaliation: tuple | None = field(default=None,init=False)
    resistance_debuffs: dict = field(default_factory=dict,init=False)
    spell_shield_until: int = field(default=0,init=False)
    directional_guard: tuple | None = field(default=None,init=False)
    stack_marks: dict = field(default_factory=dict,init=False)
    resistance_buffs: dict = field(default_factory=dict,init=False)

    def directional(self,now):
        return self.directional_guard if self.directional_guard and self.directional_guard[0]>now else None

    def reduced_resistance(self,kind,now):
        base=(self.armor if kind=="armor" else self.mr)+sum(amount for expires,k,amount in self.resistance_buffs.values() if k==kind and expires>now)
        active=[(flat,pct) for expires,k,flat,pct in self.resistance_debuffs.values() if k==kind and expires>now]
        # Explicit scenario: flat reduction then multiplicative percent reduction;
        # flat reduction may create negative resistance, percent applies only above zero.
        reduced=finite(base-sum(flat for flat,_ in active),"reduced resistance")
        return reduced*prod(1-pct for _,pct in active) if reduced>0 else reduced

    def defense(self,kind,now):
        effect=self.defenses.get(kind)
        return effect if effect is not None and effect[0]>now else None

    def control_protected(self,now):
        return any(s.blocks_control and s.amount>0 and s.expires>now for s in self.timed_shields)
    def __post_init__(self):
        nonnegative(self.max_hp,"max_hp")
        if self.max_hp == 0:
            raise ValueError("max_hp")
        finite(self.armor,"armor")
        finite(self.mr,"mr")
        if self.hp is None:
            self.hp = self.max_hp
        nonnegative(self.hp,"hp")
        if self.hp > self.max_hp:
            raise ValueError("hp exceeds max_hp")
        nonnegative(self.shield,"shield")
        nonnegative(self.heal_multiplier,"heal_multiplier")
        if self.kind not in ("champion","monster","minion"):
            raise ValueError("target kind")

    def validate_state(self):
        # Validate without normalizing or mutating caller-supplied legacy state.
        nonnegative(self.max_hp,"max_hp")
        nonnegative(self.hp,"hp")
        if self.max_hp==0 or self.hp>self.max_hp:
            raise ValueError("invalid health state")
        finite(self.armor,"armor"); finite(self.mr,"mr")
        nonnegative(self.shield,"shield")
        nonnegative(self.heal_multiplier,"heal_multiplier")
        if self.kind not in ("champion","monster","minion") or not isinstance(self.timed_shields,list):
            raise ValueError("target state")
        if not isinstance(self.attack_guards,dict) or any(k not in ("dodge","block") or type(v) is not int or v<0 for k,v in self.attack_guards.items()):
            raise ValueError("attack guard state")
        if not isinstance(self.stack_marks,dict) or not isinstance(self.resistance_buffs,dict):
            raise ValueError("stack or resistance buff state")
        for name,entry in self.stack_marks.items():
            if not isinstance(name,str) or not name or not isinstance(entry,tuple) or len(entry)!=5:
                raise ValueError("stack mark state")
            expires,threshold,count,trigger,packet=entry
            if type(expires) is not int or expires<0 or type(threshold) is not int or threshold<1 or type(count) is not int or not 0<=count<threshold or trigger not in ("on_hit","on_attack") or not isinstance(packet,Damage):
                raise ValueError("stack mark state")
        for name,entry in self.resistance_buffs.items():
            if not isinstance(name,str) or not name or not isinstance(entry,tuple) or len(entry)!=3 or type(entry[0]) is not int or entry[0]<0 or entry[1] not in ("armor","mr"):
                raise ValueError("resistance buff state")
            nonnegative(entry[2],"resistance bonus")
        if type(self.spell_shield_until) is not int or self.spell_shield_until<0:
            raise ValueError("spell shield state")
        if self.directional_guard is not None:
            g=self.directional_guard
            if not isinstance(g,tuple) or len(g)!=3 or type(g[0]) is not int or g[0]<0 or g[2] not in ("front","rear",None):
                raise ValueError("directional guard state")
            if nonnegative(g[1],"directional reduction")>1:
                raise ValueError("directional reduction")
        if not isinstance(self.defenses,dict):
            raise ValueError("defense state")
        for key,entry in self.defenses.items():
            if key not in ("untargetable","damage_immunity","death_floor") or not isinstance(entry,tuple) or len(entry)!=2 or type(entry[0]) is not int or entry[0]<0:
                raise ValueError("defense state")
            if key=="death_floor":
                nonnegative(entry[1],"death floor")
                if not 0<entry[1]<=self.max_hp: raise ValueError("death floor")
            elif entry[1] is not None:
                raise ValueError("unexpected defense parameter")
        if self.retaliation is not None:
            if (not isinstance(self.retaliation,tuple) or len(self.retaliation)!=2
                    or type(self.retaliation[0]) is not int or self.retaliation[0]<0
                    or not isinstance(self.retaliation[1],Damage)):
                raise ValueError("retaliation state")
        if not isinstance(self.resistance_debuffs,dict):
            raise ValueError("resistance debuff state")
        for name,entry in self.resistance_debuffs.items():
            if not isinstance(name,str) or not name or not isinstance(entry,tuple) or len(entry)!=4 or type(entry[0]) is not int or entry[0]<0 or entry[1] not in ("armor","mr"):
                raise ValueError("resistance debuff state")
            nonnegative(entry[2],"flat reduction")
            if nonnegative(entry[3],"percent reduction")>1: raise ValueError("percent reduction")
        names=set()
        for pool in self.timed_shields:
            if not isinstance(pool,TimedShield):
                raise ValueError("shield state")
            pool.__post_init__()
            if pool.name in names:
                raise ValueError("duplicate shield name")
            names.add(pool.name)
        nonnegative(self.shield+sum(x.amount for x in self.timed_shields),"shield total")

    def receive(self, packet, modifiers=None, *, now=0):
        self.validate_state()
        if not isinstance(packet,Damage) or (modifiers is not None and not isinstance(modifiers,Modifiers)):
            raise ValueError("damage packet or modifiers")
        m = modifiers if modifiers is not None else Modifiers()
        if type(now) is not int or now<0:
            raise ValueError("time")
        armor = effective_resistance(self.reduced_resistance("armor",now),m.armor_pen_pct,m.armor_pen_flat)
        mr = effective_resistance(self.reduced_resistance("mr",now),m.magic_pen_pct,m.magic_pen_flat)
        amounts={"physical":packet.physical*m.physical_multiplier*resistance_multiplier(armor),
                 "magic":packet.magic*m.magic_multiplier*resistance_multiplier(mr),
                 "true":packet.true*m.true_multiplier}
        mitigated=sum(amounts.values())
        nonnegative(mitigated,"mitigated damage")
        if type(now) is not int or now<0:
            raise ValueError("time")
        pools=deepcopy([s for s in self.timed_shields if s.expires>now and s.amount>0])
        pools.sort(key=lambda s:(s.kind=="all",s.expires,s.name))
        hp,shield=self.hp,self.shield
        absorbed=0
        prevented=0
        actual_by_type={}
        immunity=self.defense("damage_immunity",now)
        floor=self.defense("death_floor",now)
        minimum=min(hp,floor[1]) if floor else 0
        for kind,value in amounts.items():
            if immunity:
                prevented+=value
                actual_by_type[kind]=0
                continue
            if hp>0:
                for pool in pools:
                    if pool.kind in (kind,"all"):
                        take=min(pool.amount,value)
                        pool.amount-=take
                        value-=take
                        absorbed+=take
                take=min(shield,value)
                shield-=take
                value-=take
                absorbed+=take
            actual_by_type[kind]=min(max(0,hp-minimum),value)
            if floor and hp>0:
                prevented+=max(0,value-actual_by_type[kind])
            hp-=actual_by_type[kind]
        pools=[s for s in pools if s.amount>0]
        remaining_shield=shield+sum(s.amount for s in pools)
        nonnegative(remaining_shield,"remaining shield")
        actual=sum(actual_by_type.values())
        self.hp,self.shield,self.timed_shields=hp,shield,pools
        return {"mitigated":mitigated,"actual":actual,"absorbed":absorbed,
                "actual_by_type":actual_by_type,"overkill":max(0,mitigated-absorbed-actual-prevented),"prevented":prevented,
                "remaining_hp":hp,"remaining_shield":remaining_shield,
                "effective_armor":armor,"effective_mr":mr}

    def heal(self, amount):
        self.validate_state()
        nonnegative(amount,"heal amount")
        effective=amount*self.heal_multiplier
        nonnegative(effective,"effective healing")
        actual=min(self.max_hp-self.hp,effective) if self.hp > 0 else 0
        self.hp+=actual
        return {"actual":actual,"unused":effective-actual,"remaining_hp":self.hp}

    def grant_shield(self, amount):
        self.validate_state()
        nonnegative(amount,"shield amount")
        if self.hp <= 0:
            raise ValueError("defeated recipient")
        total=self.shield+amount
        nonnegative(total+sum(x.amount for x in self.timed_shields),"total shield")
        self.shield=total
        return self.shield

@dataclass(frozen=True)
class Policy:
    attack_speed: float = 1.0
    attack_speed_ratio: float = .679
    attack_speed_cap: float = 2.5
    crit_multiplier: float = 1.75
    haste: float = 0
    # No default reset coefficient: upstream does not establish it.
    takedown_remaining_reduction: float | None = None
    w_attack_reset: bool = False
    documented_yi: bool = False
    extended_yi: bool = False
    lifesteal: float = 0
    omnivamp: float = 0
    def __post_init__(self):
        for k in ("attack_speed","attack_speed_ratio","attack_speed_cap","crit_multiplier","haste","lifesteal","omnivamp"):
            nonnegative(getattr(self,k),k)
        if self.attack_speed <= 0 or self.attack_speed_cap <= 0 or self.crit_multiplier < 1:
            raise ValueError("invalid attack speed or crit policy")
        if self.takedown_remaining_reduction is not None:
            nonnegative(self.takedown_remaining_reduction,"takedown_remaining_reduction")
            if self.takedown_remaining_reduction > 1:
                raise ValueError("reduction exceeds 1")
        if any(type(x) is not bool for x in (self.w_attack_reset,self.documented_yi,self.extended_yi)):
            raise ValueError("w_attack_reset")

@dataclass(frozen=True)
class Proc:
    """Synthetic scenario proc, not a claim about a named item/rune."""
    name: str
    trigger: str
    damage: Damage
    cooldown_ms: int = 0
    current_hp_ratio: float | None = None
    minimum: float = 0
    monster_cap: float | None = None
    hp_sample: str = "post_base"
    attack_speed_per_stack: float = 0
    stack_cap: int = 0
    def __post_init__(self):
        if not isinstance(self.name,str) or not self.name or self.trigger not in ("on_attack","on_hit"):
            raise ValueError("proc identity")
        if not isinstance(self.damage,Damage) or type(self.cooldown_ms) is not int or self.cooldown_ms < 0:
            raise ValueError("proc configuration")
        nonnegative(self.attack_speed_per_stack,"proc stack attack speed")
        if type(self.stack_cap) is not int or not 0<=self.stack_cap<=100 or bool(self.stack_cap)!=bool(self.attack_speed_per_stack):
            raise ValueError("proc attack speed stack configuration")
        nonnegative(self.attack_speed_per_stack*self.stack_cap,"proc stack maximum")
        if self.hp_sample not in ("pre_base", "post_base"):
            raise ValueError("proc HP sample")
        if self.current_hp_ratio is None:
            if self.minimum != 0 or self.monster_cap is not None or self.hp_sample != "post_base":
                raise ValueError("HP proc parameters require a ratio")
        else:
            if nonnegative(self.current_hp_ratio, "current HP ratio") > 1 or self.damage != Damage():
                raise ValueError("bounded HP proc requires zero fixed packet and ratio <= 1")
            nonnegative(self.minimum, "minimum")
            if self.monster_cap is not None:
                nonnegative(self.monster_cap, "monster cap")

    def packet(self, target, hp_before):
        if self.current_hp_ratio is None:
            return self.damage
        hp = hp_before if self.hp_sample == "pre_base" else target.hp
        value = max(self.minimum, hp * self.current_hp_ratio)
        if target.kind == "monster" and self.monster_cap is not None:
            value = min(self.monster_cap, value)
        return Damage(physical=value)

def checkpoint(c):
    """Capture mutable state without copying append-only histories."""
    yi=c.yi
    state=deepcopy({f.name:getattr(yi,f.name) for f in fields(yi) if f.name!="events"})
    targets=[*c.targets.values()]
    if c.self_target is not None:
        targets.append(c.self_target)
    states=[(t,deepcopy(vars(t))) for t in targets]
    adapter=(c.next_attack,c._cursor,dict(c._proc_ready),c.policy,dict(c._buffs),dict(c._ally_hits),dict(c._proc_stacks))
    return state,states,len(yi.events),len(c.trace),adapter

def restore(c, saved):
    state,states,n_events,n_trace,adapter=saved
    for k,v in state.items(): setattr(c.yi,k,v)
    del c.yi.events[n_events:]
    del c.trace[n_trace:]
    for t,s in states:
        vars(t).clear(); vars(t).update(s)
    c.next_attack,c._cursor,c._proc_ready,c.policy,c._buffs,c._ally_hits,c._proc_stacks=adapter

def atomic(action):
    @wraps(action)
    def wrapped(self,*args,**kwargs):
        self.validate_state()
        saved=checkpoint(self)
        try:
            result=action(self,*args,**kwargs)
            self.validate_state()
            return result
        except Exception:
            restore(self,saved)
            raise
    return wrapped

@dataclass
class Combat:
    yi: YiState
    targets: dict[str, Target]
    policy: Policy = field(default_factory=Policy)
    procs: tuple[Proc,...] = ()
    self_target: Target | None = None
    outgoing: Modifiers = field(default_factory=Modifiers)
    next_attack: int = field(default=0,init=False)
    trace: list = field(default_factory=list,init=False)
    _cursor: int = field(default=0,init=False)
    _proc_ready: dict = field(default_factory=dict,init=False)
    _proc_stacks: dict = field(default_factory=dict,init=False)
    _buffs: dict = field(default_factory=dict,init=False)
    _ally_hits: dict = field(default_factory=dict,init=False)

    @atomic
    def grant_ally_hit(self,name,packet,duration,trigger="on_hit",charges=None):
        self._alive()
        if not isinstance(name,str) or not name or not isinstance(packet,Damage) or type(duration) is not int or duration<=0 or trigger not in ("on_hit","on_attack"):
            raise ValueError("ally hit configuration")
        if name in self._ally_hits or any(p.name==name for p in self.procs):
            raise ValueError("duplicate proc name")
        if charges is not None and (type(charges) is not int or charges<=0):
            raise ValueError("positive integer charges required")
        self._ally_hits[name]=(self.yi.now+duration,trigger,packet,charges)
        self.trace.append({"time_ms":self.yi.now,"kind":"ally_hit_start","name":name,"trigger":trigger,"charges":charges,"expires":self.yi.now+duration,"status":"scenario_model"})

    @atomic
    def grant_resistance_debuff(self,target,name,kind,duration,flat=0,percent=0):
        t=self._target(target)
        if not isinstance(name,str) or not name or kind not in ("armor","mr") or type(duration) is not int or duration<=0:
            raise ValueError("resistance debuff configuration")
        nonnegative(flat,"flat reduction")
        if nonnegative(percent,"percent reduction")>1:
            raise ValueError("percent reduction")
        if name in t.resistance_debuffs:
            raise ValueError("duplicate resistance debuff")
        t.resistance_debuffs[name]=(self.yi.now+duration,kind,flat,percent)
        t.reduced_resistance(kind,self.yi.now)
        self.trace.append({"time_ms":self.yi.now,"kind":"resistance_debuff_start","target":target,"name":name,"resistance":kind,"flat":flat,"percent":percent,"expires":self.yi.now+duration,"status":"scenario_model"})

    def _bonus(self,kind,time):
        return sum(amount for expires,k,amount in self._buffs.values() if k==kind and expires>time)

    def _buffed_stats(self,time):
        ad=self._bonus("ad",time)
        return (nonnegative(self.yi.total_ad+ad,"effective total AD"),
                nonnegative(self.yi.bonus_ad+ad,"effective bonus AD"),
                nonnegative(self.yi.ap+self._bonus("ap",time),"effective AP"))

    def tenacity(self,time):
        return 1-prod(1-a for e,k,a in self._buffs.values() if k=="tenacity" and e>time)

    def buff_snapshot(self):
        return {name:{"expires":e,"kind":k,"amount":a} for name,(e,k,a) in sorted(self._buffs.items()) if e>self.yi.now}

    @atomic
    def grant_buff(self,name,kind,amount,duration):
        self._alive()
        if not self.policy.extended_yi:
            raise UnsupportedMechanic("ally buffs require extended profile")
        if not isinstance(name,str) or not name or kind not in BUFF_KINDS or type(duration) is not int or duration<=0:
            raise ValueError("buff configuration")
        nonnegative(amount,"buff amount")
        if kind=="tenacity" and amount>1:
            raise ValueError("tenacity fraction exceeds one")
        if name in self._buffs:
            raise ValueError("duplicate active buff")
        self._buffs[name]=(self.yi.now+duration,kind,amount)
        self.trace.append({"time_ms":self.yi.now,"kind":"ally_buff_start","name":name,"buff":kind,"amount":amount,"expires":self.yi.now+duration,"status":"scenario_model"})

    @atomic
    def ally_heal(self,amount,*,overheal_ratio=0,shield_name=None,shield_duration=None,shield_cap=None,source="ally_scenario"):
        self._alive()
        if self.self_target is None: raise ValueError("Yi health state required")
        nonnegative(overheal_ratio,"overheal ratio")
        if overheal_ratio>1: raise ValueError("overheal ratio exceeds one")
        if overheal_ratio:
            if not isinstance(shield_name,str) or not shield_name or type(shield_duration) is not int or shield_duration<=0:
                raise ValueError("overheal shield identity and duration")
            nonnegative(shield_cap,"overheal shield cap")
        elif any(x is not None for x in (shield_name,shield_duration,shield_cap)):
            raise ValueError("overheal parameters require positive ratio")
        result=self.self_target.heal(amount)
        self.trace.append({"time_ms":self.yi.now,"kind":"heal","source":source,**result,"status":"scenario_model"})
        if overheal_ratio:
            amount=min(shield_cap,result["unused"]*overheal_ratio)
            if amount:
                self.grant_timed_shield(None,shield_name,amount,shield_duration)
                self.trace.append({"time_ms":self.yi.now,"kind":"overheal_shield","name":shield_name,"amount":amount,"status":"scenario_model"})
        return result

    def __post_init__(self):
        if not isinstance(self.yi,YiState) or not isinstance(self.policy,Policy) or not isinstance(self.outgoing,Modifiers):
            raise ValueError("combat configuration")
        if not isinstance(self.procs,(tuple,list)) or any(not isinstance(p,Proc) for p in self.procs):
            raise ValueError("proc configuration")
        self.procs=tuple(self.procs)
        if self.yi.now != 0 or self.yi.events:
            raise ValueError("fresh YiState required")
        if not isinstance(self.targets,dict) or not self.targets or any(not isinstance(k,str) or not k or not isinstance(v,Target) for k,v in self.targets.items()):
            raise ValueError("targets")
        self.targets=dict(self.targets)
        if len({id(v) for v in self.targets.values()}) != len(self.targets):
            raise ValueError("targets must have distinct state")
        if self.self_target is not None and (not isinstance(self.self_target,Target) or any(self.self_target is t for t in self.targets.values())):
            raise ValueError("distinct Yi health state required")
        if len({p.name for p in self.procs}) != len(self.procs):
            raise ValueError("duplicate proc names")

    def validate_state(self):
        if not isinstance(self.yi,YiState) or not isinstance(self.policy,Policy) or not isinstance(self.outgoing,Modifiers):
            raise ValueError("combat configuration")
        self.yi.__post_init__()
        y=self.yi
        for key in ("now","passive_stacks","passive_until","q_until","w_until","w_guard_until","w_ticks","e_until","r_until"):
            value=getattr(y,key)
            if type(value) is not int or value<0:
                raise ValueError("invalid clock or counter: "+key)
        if y.r_rank==0 and y.r_active:
            raise ValueError("unlearned R cannot be active")
        if y.passive_stacks>y.passive_threshold:
            raise ValueError("invalid passive stacks")
        if y.passive_stacks and y.passive_until<=y.now:
            raise ValueError("expired passive state")
        if not isinstance(y.ready_at,dict) or set(y.ready_at)!=set("QWER") or any(type(v) is not int or v<0 for v in y.ready_at.values()):
            raise ValueError("cooldown state")
        if not isinstance(y.events,list) or not isinstance(self.trace,list) or type(self._cursor) is not int or self._cursor!=len(y.events):
            raise ValueError("unconsumed or invalid core history")
        if not isinstance(self.targets,dict) or not self.targets or any(not isinstance(k,str) or not k or not isinstance(v,Target) for k,v in self.targets.items()):
            raise ValueError("target state")
        targets=list(self.targets.values())
        if self.self_target is not None:
            if not isinstance(self.self_target,Target): raise ValueError("Yi health state")
            targets.append(self.self_target)
        if len({id(v) for v in targets})!=len(targets):
            raise ValueError("aliased target state")
        for target in targets: target.validate_state()
        if not isinstance(y.q_marks,dict) or not isinstance(y.q_profile_damage,dict):
            raise ValueError("Q state")
        if y.q_marks:
            if y.q_until<=y.now or any(k not in self.targets or type(v) is not int or v<1 for k,v in y.q_marks.items()) or sum(y.q_marks.values())!=Q_MARK_COUNT:
                raise ValueError("pending Q state")
        elif y.q_until>y.now:
            raise ValueError("Q window without pending marks")
        if y.q_profile_damage and set(y.q_profile_damage)!=set(y.q_marks):
            raise ValueError("Q profile state")
        for value in y.q_profile_damage.values(): nonnegative(value,"Q profile")
        if type(y.w_pause_effects) is not bool or y.w_ticks>W_MAX_TICKS:
            raise ValueError("W counter or pause state")
        if y.w_started is not None:
            if (type(y.w_started) is not int or not 0<=y.w_started<=y.now<y.w_until
                    or y.w_until!=y.w_started+W_CHANNEL_MS or y.w_guard_until!=y.w_started+W_GUARD_MS
                    or y.w_ticks!=(y.now-y.w_started)//W_TICK_MS or y.w_ticks>=W_MAX_TICKS or y.q_marks):
                raise ValueError("W channel state")
        elif y.w_pause_effects:
            raise ValueError("W pause without channel")
        if type(self.next_attack) is not int or self.next_attack<0:
            raise ValueError("attack clock")
        if not isinstance(self.procs,tuple) or any(not isinstance(p,Proc) for p in self.procs) or len({p.name for p in self.procs})!=len(self.procs):
            raise ValueError("proc state")
        if not isinstance(self._ally_hits,dict):
            raise ValueError("ally hit state")
        for name,entry in self._ally_hits.items():
            if not isinstance(name,str) or not name or not isinstance(entry,tuple) or len(entry)!=4 or type(entry[0]) is not int or entry[0]<=y.now or entry[1] not in ("on_hit","on_attack") or not isinstance(entry[2],Damage) or (entry[3] is not None and (type(entry[3]) is not int or entry[3]<=0)):
                raise ValueError("ally hit state")
        if set(self._ally_hits)&{p.name for p in self.procs}:
            raise ValueError("duplicate proc name")
        if not isinstance(self._buffs,dict):
            raise ValueError("buff state")
        for name,entry in self._buffs.items():
            if not isinstance(name,str) or not name or not isinstance(entry,tuple) or len(entry)!=3 or type(entry[0]) is not int or entry[0]<=y.now or entry[1] not in BUFF_KINDS:
                raise ValueError("buff state")
            nonnegative(entry[2],"buff amount")
            if entry[1]=="tenacity" and entry[2]>1: raise ValueError("tenacity fraction")
        self._buffed_stats(y.now)
        for kind in ("attack_speed","movement_speed","damage_amp","attack_range"):
            nonnegative(self._bonus(kind,y.now),"buff total")
        if not isinstance(self._proc_ready,dict) or not set(self._proc_ready)<={p.name for p in self.procs} or any(type(v) is not int or v<0 for v in self._proc_ready.values()):
            raise ValueError("proc cooldown state")
        caps={p.name:p.stack_cap for p in self.procs if p.stack_cap}
        if not isinstance(self._proc_stacks,dict) or any(k not in caps or type(v) is not int or not 1<=v<=caps[k] for k,v in self._proc_stacks.items()):
            raise ValueError("proc stack state")

    def _recipient(self, target):
        return self.self_target if target is None else self._target(target)

    def _target(self, name):
        if not isinstance(name,str) or name not in self.targets or self.targets[name].hp <= 0:
            raise ValueError("unknown or defeated target")
        return self.targets[name]

    def _damage(self, time, target, packet, source, *, lifesteal_eligible=False, source_kind="ability"):
        if self.targets[target].hp <= 0:
            self.trace.append({"time_ms":time,"kind":"damage_skipped","target":target,"source":source,"reason":"defeated"})
            return
        if self.targets[target].defense("untargetable",time):
            self.trace.append({"time_ms":time,"kind":"damage_skipped","target":target,"source":source,"reason":"untargetable"})
            return
        recipient=self.targets[target]
        if source=="Q" and source_kind=="ability" and recipient.spell_shield_until>time:
            recipient.spell_shield_until=0
            self.trace.append({"time_ms":time,"kind":"spell_shield_consumed","target":target,"source":source,"status":"scenario_model"})
            return
        amp=self._bonus("damage_amp",time)
        outgoing=self.outgoing if not amp else stack_modifiers(self.outgoing,Modifiers(physical_multiplier=1+amp,magic_multiplier=1+amp,true_multiplier=1+amp))
        guard=recipient.directional(time)
        if guard:
            if guard[2] is None:
                raise UnsupportedMechanic("explicit outgoing source side required")
            if guard[2]=="front":
                factor=1-guard[1]
                outgoing=stack_modifiers(outgoing,Modifiers(physical_multiplier=factor,magic_multiplier=factor,true_multiplier=factor))
        result=recipient.receive(packet,outgoing,now=time)
        self.trace.append({"time_ms":time,"kind":"damage","target":target,"source":source,"source_kind":source_kind,
                           "physical":packet.physical,"magic":packet.magic,"true":packet.true,
                           **result,"status":"scenario_model"})
        if self.self_target is not None and self.self_target.hp>0:
            heal=result["actual"]*self.policy.omnivamp
            if lifesteal_eligible:
                heal+=result["actual_by_type"]["physical"]*self.policy.lifesteal
            if heal:
                healed=self.self_target.heal(heal)
                self.trace.append({"time_ms":time,"kind":"heal","source":"scenario_vamp",**healed,"status":"scenario_model"})

    def _drain(self, crit_primary=False, crit_secondary=False):
        for event in self.yi.events[self._cursor:]:
            p=event.payload
            self.trace.append({"time_ms":event.time_ms,"kind":"core_event","event":event.kind,"payload":deepcopy(p)})
            if event.kind == "q_raw_damage":
                self._damage(event.time_ms,p["target"],Damage(physical=p["physical"]),"Q")
            elif event.kind == "w_minimum_heal_tick" and self.self_target is not None:
                amount=p["amount"]
                source="W_minimum"
                if self.policy.extended_yi:
                    from .profile import w_scaled_tick
                    amount=w_scaled_tick(self.yi.w_rank,self._buffed_stats(event.time_ms)[2],hp=self.self_target.hp,max_hp=self.self_target.max_hp)
                    source="W_scaled_scenario"
                result=self.self_target.heal(amount)
                self.trace.append({"time_ms":event.time_ms,"kind":"heal","source":source,
                                   **result,"status":"scenario_model"})
            elif event.kind == "auto_hit":
                target=p["target"]
                if self.targets[target].hp <= 0:
                    self.trace.append({"time_ms":event.time_ms,"kind":"hit_skipped","target":target,"reason":"defeated"})
                    continue
                secondary=p["secondary"]
                crit=crit_secondary if secondary else crit_primary
                multiplier=self.policy.crit_multiplier if crit else 1
                # Base damage first; proc damage in declared order. No recursive proc.
                hp_before = self.targets[target].hp
                self._damage(event.time_ms,target,Damage(physical=p["physical"]*multiplier,true=p["true"]),"P" if secondary else "AA",lifesteal_eligible=True,source_kind="secondary_auto" if secondary else "primary_auto")
                for proc in self.procs:
                    if self.targets[target].hp <= 0:
                        break
                    if proc.trigger == "on_attack" and secondary:
                        continue
                    if event.time_ms < self._proc_ready.get(proc.name,0):
                        continue
                    self._proc_ready[proc.name]=event.time_ms+proc.cooldown_ms
                    self._damage(event.time_ms,target,proc.packet(self.targets[target], hp_before),proc.name,source_kind="synthetic_proc")
                    if proc.stack_cap:
                        old=self._proc_stacks.get(proc.name,0)
                        count=min(proc.stack_cap,old+1)
                        self._proc_stacks[proc.name]=count
                        if count!=old:
                            self.trace.append({"time_ms":event.time_ms,"kind":"proc_as_stack",
                                               "source":proc.name,"stacks":count,"bonus_as":count*proc.attack_speed_per_stack,
                                               "status":"scenario_model"})
                for name,(expires,trigger,packet,charges) in sorted(self._ally_hits.items()):
                    if self.targets[target].hp<=0:
                        break
                    if expires<=event.time_ms or (secondary and trigger=="on_attack"):
                        continue
                    self._damage(event.time_ms,target,packet,name,source_kind="ally_proc")
                    if charges is not None:
                        remaining=charges-1
                        self.trace.append({"time_ms":event.time_ms,"kind":"ally_charge_used","name":name,"remaining":remaining,"status":"scenario_model"})
                        if remaining:
                            self._ally_hits[name]=(expires,trigger,packet,remaining)
                        else:
                            del self._ally_hits[name]
                for name,(expires,threshold,count,trigger,packet) in sorted(self.targets[target].stack_marks.items()):
                    if self.targets[target].hp<=0:
                        break
                    if expires<=event.time_ms or (secondary and trigger=="on_attack"):
                        continue
                    count+=1
                    self.trace.append({"time_ms":event.time_ms,"kind":"stack_mark_progress","target":target,"name":name,"count":count,"threshold":threshold,"status":"scenario_model"})
                    if count==threshold:
                        self._damage(event.time_ms,target,packet,name,source_kind="stack_proc")
                        count=0
                    self.targets[target].stack_marks[name]=(expires,threshold,count,trigger,packet)
        self._cursor=len(self.yi.events)

    def _alive(self):
        if self.self_target is not None and self.self_target.hp <= 0:
            raise ValueError("Yi defeated")

    @atomic
    def incoming(self,packet,*,origin="champion",targeting="targeted",modifiers=None,hit_kind="unspecified",source_side=None):
        """Resolved incoming packet; targeting classification is supplied by caller."""
        self._alive()
        if self.self_target is None:
            raise ValueError("Yi health state required")
        if (not isinstance(packet,Damage) or source_side not in (None,"front","rear") or hit_kind not in ("unspecified","basic_attack","ability") or targeting not in ("targeted","persistent","area")
                or not isinstance(origin,str) or not origin
                or (modifiers is not None and not isinstance(modifiers,Modifiers))):
            raise ValueError("incoming packet, targeting, origin or modifiers")
        if self.yi.untargetable or self.self_target.defense("untargetable",self.yi.now):
            if targeting == "targeted":
                result={"blocked":True,"reason":"scenario_untargetable"}
                self.trace.append({"time_ms":self.yi.now,"kind":"incoming_blocked",**result})
                return result
            raise UnsupportedMechanic("Q persistent/area interaction not established")
        guard=self._active_guard(self.self_target,self.yi.now)
        if guard and hit_kind=="unspecified":
            raise UnsupportedMechanic("explicit hit classification required during attack guard")
        if guard and hit_kind=="basic_attack":
            result={"blocked":True,"reason":"scenario_"+guard}
            self.trace.append({"time_ms":self.yi.now,"kind":"incoming_blocked",**result,"status":"scenario_model"})
            return result
        if self.self_target.spell_shield_until>self.yi.now and origin!="turret":
            if hit_kind=="unspecified":
                raise UnsupportedMechanic("explicit incoming hit kind required for spell shield")
            if hit_kind=="ability":
                self.self_target.spell_shield_until=0
                result={"blocked":True,"reason":"scenario_spell_shield"}
                self.trace.append({"time_ms":self.yi.now,"kind":"spell_shield_consumed","target":None,"source":origin,"status":"scenario_model"})
                return result
        directional=self.self_target.directional(self.yi.now)
        if directional and origin!="turret":
            side=source_side if source_side is not None else directional[2]
            if side is None:
                raise UnsupportedMechanic("explicit incoming source side required")
            if side=="front":
                factor=1-directional[1]
                packet=Damage(physical=packet.physical*factor,magic=packet.magic*factor,true=packet.true*factor)
        if not self.self_target.defense("damage_immunity",self.yi.now) and (self.yi.channeling or ((self.policy.documented_yi or self.policy.extended_yi) and self.yi.now < self.yi.w_guard_until)):
            values={}
            for kind in ("physical","magic","true"):
                amount=getattr(packet,kind)
                reduction=self.yi.w_reduction(damage_kind=kind,origin=origin,documented=self.policy.documented_yi or self.policy.extended_yi,extended=self.policy.extended_yi) if amount else 0
                values[kind]=amount*(1-reduction)
            packet=Damage(**values)
        result=self.self_target.receive(packet,modifiers,now=self.yi.now)
        self.trace.append({"time_ms":self.yi.now,"kind":"incoming",**result,"status":"scenario_model"})
        if self.self_target.hp == 0:
            self.yi.interrupt_w()
            self.yi.q_marks.clear()
            self.yi.q_profile_damage.clear()
            self.yi.q_until=self.yi.e_until=self.yi.r_until=self.yi.w_guard_until=0
            self.yi.passive_stacks=0
            self.yi.emit("yi_defeated",policy="scenario_cancel_pending")
            self._drain()
        return result

    @atomic
    def advance(self,time_ms):
        self.yi.advance(time_ms)
        self._drain()
        for name in sorted(k for k,v in self._buffs.items() if v[0]<=time_ms):
            expiry=self._buffs.pop(name)[0]
            self.trace.append({"time_ms":expiry,"kind":"ally_buff_expire","name":name,"status":"scenario_model"})
        for name in sorted(k for k,v in self._ally_hits.items() if v[0]<=time_ms):
            expiry=self._ally_hits.pop(name)[0]
            self.trace.append({"time_ms":expiry,"kind":"ally_hit_expire","name":name,"status":"scenario_model"})
        for t in [*self.targets.values(),self.self_target]:
            if t is not None:
                t.resistance_debuffs={k:v for k,v in t.resistance_debuffs.items() if v[0]>time_ms}
                t.resistance_buffs={k:v for k,v in t.resistance_buffs.items() if v[0]>time_ms}
                t.stack_marks={k:v for k,v in t.stack_marks.items() if v[0]>time_ms}
                if t.spell_shield_until<=time_ms:
                    t.spell_shield_until=0
                if t.directional_guard and t.directional_guard[0]<=time_ms:
                    t.directional_guard=None
                t.timed_shields[:]=[s for s in t.timed_shields if s.expires>time_ms]
                t.attack_guards={k:v for k,v in t.attack_guards.items() if v>time_ms}
                t.defenses={k:v for k,v in t.defenses.items() if v[0]>time_ms}
                if t.retaliation is not None and t.retaliation[0]<=time_ms:
                    t.retaliation=None

    @atomic
    def grant_timed_shield(self,target,name,amount,duration,kind="all",blocks_control=False):
        t=self._recipient(target)
        if t is None or t.hp<=0 or type(duration) is not int or duration<=0:
            raise ValueError("recipient or duration")
        if any(s.name==name for s in t.timed_shields):
            raise ValueError("duplicate active shield")
        s=TimedShield(name,amount,self.yi.now+duration,kind,blocks_control)
        nonnegative(t.shield+sum(x.amount for x in t.timed_shields)+amount,"shield total")
        t.timed_shields.append(s)

    @atomic
    def grant_stack_mark(self,target,name,threshold,packet,duration,initial=0,trigger="on_hit"):
        self._alive()
        t=self._target(target)
        if not isinstance(name,str) or not name or name in t.stack_marks or not isinstance(packet,Damage) or type(duration) is not int or duration<=0 or type(threshold) is not int or threshold<1 or type(initial) is not int or not 0<=initial<threshold or trigger not in ("on_hit","on_attack"):
            raise ValueError("stack mark configuration")
        t.stack_marks[name]=(self.yi.now+duration,threshold,initial,trigger,packet)
        self.trace.append({"time_ms":self.yi.now,"kind":"stack_mark_start","target":target,"name":name,"threshold":threshold,"initial":initial,"expires":self.yi.now+duration,"status":"scenario_model"})

    @atomic
    def grant_resistance_buff(self,target,name,kind,amount,duration):
        t=self._recipient(target)
        if t is None or t.hp<=0 or not isinstance(name,str) or not name or name in t.resistance_buffs or kind not in ("armor","mr") or type(duration) is not int or duration<=0:
            raise ValueError("resistance buff configuration")
        nonnegative(amount,"resistance bonus")
        t.resistance_buffs[name]=(self.yi.now+duration,kind,amount)
        t.reduced_resistance(kind,self.yi.now)
        self.trace.append({"time_ms":self.yi.now,"kind":"resistance_buff_start","target":target,"name":name,"resistance":kind,"amount":amount,"expires":self.yi.now+duration,"status":"scenario_model"})

    @atomic
    def periodic_hit(self,target,packet,name):
        self._alive()
        self._target(target)
        if not isinstance(packet,Damage) or not isinstance(name,str) or not name:
            raise ValueError("periodic packet")
        self._damage(self.yi.now,target,packet,name,source_kind="periodic_scenario")

    @atomic
    def grant_spell_shield(self,target,duration):
        t=self._recipient(target)
        if t is None or t.hp<=0 or type(duration) is not int or duration<=0 or t.spell_shield_until>self.yi.now:
            raise ValueError("spell shield configuration")
        t.spell_shield_until=self.yi.now+duration
        self.trace.append({"time_ms":self.yi.now,"kind":"spell_shield_start","target":target,"expires":t.spell_shield_until,"status":"scenario_model"})

    @atomic
    def grant_directional(self,target,duration,reduction,source_side=None):
        t=self._recipient(target)
        if t is None or t.hp<=0 or type(duration) is not int or duration<=0 or source_side not in (None,"front","rear") or t.directional(self.yi.now):
            raise ValueError("directional configuration")
        if nonnegative(reduction,"directional reduction")>1:
            raise ValueError("directional reduction")
        if target is not None and source_side is None:
            raise ValueError("outgoing source side required")
        t.directional_guard=(self.yi.now+duration,reduction,source_side)
        self.trace.append({"time_ms":self.yi.now,"kind":"directional_start","target":target,"expires":self.yi.now+duration,"reduction":reduction,"side":source_side,"status":"scenario_model"})

    @atomic
    def directional_side(self,target,source_side):
        t=self._recipient(target)
        if t is None or t.hp<=0 or source_side not in ("front","rear") or not t.directional(self.yi.now):
            raise ValueError("directional side configuration")
        t.directional_guard=(*t.directional_guard[:2],source_side)
        self.trace.append({"time_ms":self.yi.now,"kind":"directional_side","target":target,"side":source_side,"status":"scenario_model"})

    @atomic
    def grant_retaliation(self,target,packet,duration):
        t=self._target(target)
        if self.self_target is None or not isinstance(packet,Damage) or type(duration) is not int or duration<=0:
            raise ValueError("retaliation configuration")
        if t.retaliation is not None and t.retaliation[0]>self.yi.now:
            raise ValueError("overlapping retaliation")
        t.retaliation=(self.yi.now+duration,packet)
        self.trace.append({"time_ms":self.yi.now,"kind":"retaliation_start","target":target,
                           "expires":self.yi.now+duration,"status":"scenario_model"})

    @atomic
    def grant_defense(self,target,kind,duration,floor=None):
        t=self._recipient(target)
        if t is None or t.hp<=0 or kind not in ("untargetable","damage_immunity","death_floor") or type(duration) is not int or duration<=0:
            raise ValueError("defense configuration")
        if t.defense(kind,self.yi.now):
            raise ValueError("overlapping defense")
        if kind=="death_floor":
            nonnegative(floor,"death floor")
            if not 0<floor<=t.max_hp: raise ValueError("death floor")
        elif floor is not None:
            raise ValueError("floor only for death prevention")
        t.defenses[kind]=(self.yi.now+duration,floor)
        self.trace.append({"time_ms":self.yi.now,"kind":"defense_start","target":target,"defense":kind,
                           "expires":self.yi.now+duration,"floor":floor,"status":"scenario_model"})

    @staticmethod
    def _active_guard(target,now):
        # Deterministic precedence is a scenario convention, not game proof.
        return next((k for k in ("dodge","block") if target.attack_guards.get(k,0)>now),None)

    @atomic
    def grant_attack_guard(self,target,kind,duration):
        t=self._recipient(target)
        if t is None or t.hp<=0 or kind not in ("dodge","block") or type(duration) is not int or duration<=0:
            raise ValueError("attack guard configuration")
        if t.attack_guards.get(kind,0)>self.yi.now:
            raise ValueError("duplicate active guard")
        t.attack_guards[kind]=self.yi.now+duration
        self.trace.append({"time_ms":self.yi.now,"kind":"attack_guard_start","target":target,
                           "guard":kind,"expires":self.yi.now+duration,"status":"scenario_model"})

    def effective_attack_speed(self):
        bonus = r_attack_speed_bonus(self.yi.r_rank) * self.policy.attack_speed_ratio if self.yi.r_active else 0
        speed=self.policy.attack_speed+bonus+self._bonus("attack_speed",self.yi.now)*self.policy.attack_speed_ratio
        if self._proc_stacks:
            speed+=sum(self._proc_stacks.get(p.name,0)*p.attack_speed_per_stack for p in self.procs)*self.policy.attack_speed_ratio
        return min(self.policy.attack_speed_cap,speed)

    @atomic
    def auto(self,target,*,crit_primary=False,crit_secondary=False,retarget=None,blind=False):
        self._alive()
        self._target(target)
        if self.targets[target].defense("untargetable",self.yi.now):
            raise ValueError("untargetable attack target")
        if any(type(x) is not bool for x in (crit_primary,crit_secondary,blind)):
            raise ValueError("explicit boolean crit flags")
        if self.yi.now < self.next_attack:
            raise ValueError("attack cadence")
        if self.yi.channeling or self.yi.untargetable:
            raise UnsupportedMechanic("auto while Q/W active not modeled")
        if retarget is not None and (not isinstance(retarget,str) or retarget not in self.targets or retarget==target):
            raise ValueError("invalid retarget candidate")
        current=target
        def resolve_hit():
            self._drain(crit_primary,crit_secondary)
            return self.targets[current].hp > 0
        def choose_secondary():
            nonlocal current
            if retarget is not None and self.targets[retarget].hp>0 and not self._active_guard(self.targets[retarget],self.yi.now) and not self.targets[retarget].defense("untargetable",self.yi.now):
                current=retarget
                return retarget
            return None
        interval=1000/self.effective_attack_speed()
        if not isfinite(interval):
            raise ValueError("attack interval exceeds numeric range")
        trace_start=len(self.trace)
        guard="blind" if blind else self._active_guard(self.targets[target],self.yi.now)
        if guard:
            # Hypothesis: a prevented primary hit spends cadence, not stacks or landed-hit procs.
            self.trace.append({"time_ms":self.yi.now,"kind":"attack_prevented","target":target,
                               "reason":guard,"status":"scenario_model"})
        else:
            old=(self.yi.total_ad,self.yi.bonus_ad,self.yi.ap)
            try:
                self.yi.total_ad,self.yi.bonus_ad,self.yi.ap=self._buffed_stats(self.yi.now)
                self.yi.landed_auto(target,resolve_hit=resolve_hit,secondary_retarget=choose_secondary)
            finally:
                self.yi.total_ad,self.yi.bonus_ad,self.yi.ap=old
        self.next_attack=self.yi.now+ceil(interval)
        # Explicit batch policy: one fixed retaliation for each resolved basic hit,
        # after both strikes and synthetic procs; no recursive reflection.
        landed=[row["target"] for row in self.trace[trace_start:]
                if row["kind"]=="damage" and row.get("source_kind") in ("primary_auto","secondary_auto")]
        for name in landed:
            effect=self.targets[name].retaliation
            if effect is None or effect[0]<=self.yi.now:
                continue
            if self.self_target is None or self.self_target.hp<=0:
                break
            self.trace.append({"time_ms":self.yi.now,"kind":"retaliation","source_target":name,"status":"scenario_model"})
            self.incoming(effect[1],origin="retaliation",hit_kind="ability")

    @atomic
    def cast(self,slot,*,marks=None,critical_marks=None):
        self._alive()
        if slot not in ("Q","W","E","R"):
            raise ValueError("slot")
        if slot == "Q":
            if not isinstance(marks,dict):
                raise ValueError("marks")
            for target in marks:
                self._target(target)
                if self.targets[target].defense("untargetable",self.yi.now):
                    raise ValueError("untargetable Q target")
            if self.policy.extended_yi:
                kinds={target:self.targets[target].kind for target in marks}
                old=self.yi.total_ad
                try:
                    self.yi.total_ad=self._buffed_stats(self.yi.now)[0]
                    self.yi.cast_q(marks,target_kinds=kinds,critical_marks=critical_marks)
                finally:
                    self.yi.total_ad=old
            else:
                if critical_marks is not None:
                    raise ValueError("Q critical marks require extended profile")
                self.yi.cast_q(marks)
        else:
            if marks is not None or critical_marks is not None:
                raise ValueError("marks only for Q")
            if slot=="W":
                self.yi.cast_w(pause_effects=self.policy.extended_yi)
            else:
                getattr(self.yi,"cast_"+slot.lower())()
        duration=self.yi.ready_at[slot]-self.yi.now
        self.yi.ready_at[slot]=self.yi.now+ceil(duration*100/(100+self.policy.haste))
        self.yi.emit("scenario_cooldown",slot=slot,ready_at=self.yi.ready_at[slot])
        if (slot=="W" and (self.policy.w_attack_reset or self.policy.extended_yi)) or (slot=="E" and self.policy.documented_yi):
            self.next_attack=self.yi.now
            self.yi.emit("scenario_attack_reset",slot=slot,policy="documented_5.1" if slot=="E" else ("secondary_source_scenario" if self.policy.extended_yi else "explicit_hypothesis"))
        self._drain()

    @atomic
    def interrupt_w(self):
        result=self.yi.interrupt_w()
        self._drain()
        return result

    @atomic
    def takedown(self):
        self._alive()
        self.yi.takedown()
        fraction=self.policy.takedown_remaining_reduction
        if fraction is not None or self.policy.documented_yi:
            # Explicit scenario hypothesis: Highlander's passive requires learning R.
            fractions={slot:(0 if self.yi.r_rank==0 else (fraction if fraction is not None else (.9 if slot=="W" else .7))) for slot in "QWE"}
            before={slot:max(0,self.yi.ready_at[slot]-self.yi.now) for slot in fractions}
            for slot,rate in fractions.items():
                # Round remaining milliseconds upward, correcting float representation near integers.
                if before[slot]>0 and rate>0:
                    self.yi.ready_at[slot]=self.yi.now+ceil(before[slot]*(1-rate)-1e-9)
            after={slot:max(0,self.yi.ready_at[slot]-self.yi.now) for slot in fractions}
            self.yi.emit("scenario_takedown_reduction",fractions=fractions,before_ms=before,after_ms=after,r_learned=self.yi.r_rank>0,policy="unlearned_R_scenario" if self.yi.r_rank==0 else ("explicit_hypothesis" if fraction is not None else "documented_5.1"))
        self._drain()

    def summary(self):
        from .profile import r_move_speed_bonus
        return {"time_ms":self.yi.now,
                "r_move_speed_bonus":r_move_speed_bonus(self.yi.r_rank) if self.policy.extended_yi and self.yi.r_active else None,"targets":{k:v.hp for k,v in self.targets.items()},
                "yi_hp":self.self_target.hp if self.self_target is not None else None,
                "damage":sum(x["actual"] for x in self.trace if x["kind"]=="damage"),
                "shield_damage":sum(x["absorbed"] for x in self.trace if x["kind"]=="damage"),
                "incoming_hp_damage":sum(x["actual"] for x in self.trace if x["kind"]=="incoming"),
                "healing":sum(x["actual"] for x in self.trace if x["kind"]=="heal"),
                "status":"scenario_model","client_verified":False}
