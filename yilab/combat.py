"""Scenario-level combat adapter. Explicit assumptions; not a live-game oracle."""
from dataclasses import dataclass, field
from math import ceil, isfinite
from .mechanics import YiState, UnsupportedMechanic, nonnegative, r_attack_speed_bonus

def finite(value, name):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not isfinite(value):
        raise ValueError(name)
    return value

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

@dataclass
class Target:
    max_hp: float
    armor: float = 0
    mr: float = 0
    hp: float | None = None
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

    def receive(self, packet):
        mitigated = (packet.physical * resistance_multiplier(self.armor)
                     + packet.magic * resistance_multiplier(self.mr) + packet.true)
        actual = min(self.hp, mitigated)
        self.hp -= actual
        return {"mitigated":mitigated,"actual":actual,"overkill":mitigated-actual,"remaining_hp":self.hp}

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
    def __post_init__(self):
        for k in ("attack_speed","attack_speed_ratio","attack_speed_cap","crit_multiplier","haste"):
            nonnegative(getattr(self,k),k)
        if self.attack_speed <= 0 or self.attack_speed_cap <= 0 or self.crit_multiplier < 1:
            raise ValueError("invalid attack speed or crit policy")
        if self.takedown_remaining_reduction is not None:
            nonnegative(self.takedown_remaining_reduction,"takedown_remaining_reduction")
            if self.takedown_remaining_reduction > 1:
                raise ValueError("reduction exceeds 1")
        if type(self.w_attack_reset) is not bool:
            raise ValueError("w_attack_reset")

@dataclass(frozen=True)
class Proc:
    """Synthetic scenario proc, not a claim about a named item/rune."""
    name: str
    trigger: str
    damage: Damage
    cooldown_ms: int = 0
    def __post_init__(self):
        if not isinstance(self.name,str) or not self.name or self.trigger not in ("on_attack","on_hit"):
            raise ValueError("proc identity")
        if not isinstance(self.damage,Damage) or type(self.cooldown_ms) is not int or self.cooldown_ms < 0:
            raise ValueError("proc configuration")

@dataclass
class Combat:
    yi: YiState
    targets: dict[str, Target]
    policy: Policy = field(default_factory=Policy)
    procs: tuple[Proc,...] = ()
    next_attack: int = field(default=0,init=False)
    trace: list = field(default_factory=list,init=False)
    _cursor: int = field(default=0,init=False)
    _proc_ready: dict = field(default_factory=dict,init=False)

    def __post_init__(self):
        if self.yi.now != 0 or self.yi.events:
            raise ValueError("fresh YiState required")
        if not self.targets or any(not isinstance(k,str) or not k or not isinstance(v,Target) for k,v in self.targets.items()):
            raise ValueError("targets")
        if len({id(v) for v in self.targets.values()}) != len(self.targets):
            raise ValueError("targets must have distinct state")
        if len({p.name for p in self.procs}) != len(self.procs):
            raise ValueError("duplicate proc names")

    def _target(self, name):
        if name not in self.targets or self.targets[name].hp <= 0:
            raise ValueError("unknown or defeated target")
        return self.targets[name]

    def _damage(self, time, target, packet, source):
        if self.targets[target].hp <= 0:
            self.trace.append({"time_ms":time,"kind":"damage_skipped","target":target,"source":source,"reason":"defeated"})
            return
        result=self.targets[target].receive(packet)
        self.trace.append({"time_ms":time,"kind":"damage","target":target,"source":source,
                           "physical":packet.physical,"magic":packet.magic,"true":packet.true,
                           **result,"status":"scenario_model"})

    def _drain(self, crit_primary=False, crit_secondary=False):
        for event in self.yi.events[self._cursor:]:
            p=event.payload
            self.trace.append({"time_ms":event.time_ms,"kind":"core_event","event":event.kind,"payload":dict(p)})
            if event.kind == "q_raw_damage":
                self._damage(event.time_ms,p["target"],Damage(physical=p["physical"]),"Q")
            elif event.kind == "auto_hit":
                target=p["target"]
                if self.targets[target].hp <= 0:
                    self.trace.append({"time_ms":event.time_ms,"kind":"hit_skipped","target":target,"reason":"defeated"})
                    continue
                secondary=p["secondary"]
                crit=crit_secondary if secondary else crit_primary
                multiplier=self.policy.crit_multiplier if crit else 1
                # Base damage first; proc damage in declared order. No recursive proc.
                self._damage(event.time_ms,target,Damage(physical=p["physical"]*multiplier,true=p["true"]),"P" if secondary else "AA")
                for proc in self.procs:
                    if self.targets[target].hp <= 0:
                        break
                    if proc.trigger == "on_attack" and secondary:
                        continue
                    if event.time_ms < self._proc_ready.get(proc.name,0):
                        continue
                    self._proc_ready[proc.name]=event.time_ms+proc.cooldown_ms
                    self._damage(event.time_ms,target,proc.damage,proc.name)
        self._cursor=len(self.yi.events)

    def advance(self,time_ms):
        self.yi.advance(time_ms)
        self._drain()

    def effective_attack_speed(self):
        bonus = r_attack_speed_bonus(self.yi.r_rank) * self.policy.attack_speed_ratio if self.yi.r_active else 0
        return min(self.policy.attack_speed_cap,self.policy.attack_speed+bonus)

    def auto(self,target,*,crit_primary=False,crit_secondary=False):
        self._target(target)
        if type(crit_primary) is not bool or type(crit_secondary) is not bool:
            raise ValueError("explicit boolean crit flags")
        if self.yi.now < self.next_attack:
            raise ValueError("attack cadence")
        self.yi.landed_auto(target)
        self.next_attack=self.yi.now+ceil(1000/self.effective_attack_speed())
        self._drain(crit_primary,crit_secondary)

    def cast(self,slot,*,marks=None):
        if slot not in ("Q","W","E","R"):
            raise ValueError("slot")
        if slot == "Q":
            if not isinstance(marks,dict):
                raise ValueError("marks")
            for target in marks:
                self._target(target)
            self.yi.cast_q(marks)
        else:
            if marks is not None:
                raise ValueError("marks only for Q")
            getattr(self.yi,"cast_"+slot.lower())()
        duration=self.yi.ready_at[slot]-self.yi.now
        self.yi.ready_at[slot]=self.yi.now+ceil(duration*100/(100+self.policy.haste))
        self.yi.emit("scenario_cooldown",slot=slot,ready_at=self.yi.ready_at[slot])
        if slot=="W" and self.policy.w_attack_reset:
            self.next_attack=self.yi.now
            self.yi.emit("scenario_attack_reset",policy="explicit_hypothesis")
        self._drain()

    def interrupt_w(self):
        result=self.yi.interrupt_w()
        self._drain()
        return result

    def takedown(self):
        self.yi.takedown()
        fraction=self.policy.takedown_remaining_reduction
        if fraction is not None:
            for slot in "QWE":
                remaining=max(0,self.yi.ready_at[slot]-self.yi.now)
                self.yi.ready_at[slot]=self.yi.now+ceil(remaining*(1-fraction))
            self.yi.emit("scenario_takedown_reduction",fraction=fraction,policy="explicit_hypothesis")
        self._drain()

    def summary(self):
        return {"time_ms":self.yi.now,"targets":{k:v.hp for k,v in self.targets.items()},
                "damage":sum(x["actual"] for x in self.trace if x["kind"]=="damage"),
                "status":"scenario_model","client_verified":False}
