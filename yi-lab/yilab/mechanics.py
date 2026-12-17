"""Partial inherited Wild Rift Yi model. All times are integer milliseconds.

Damage is raw before defenses. No unsupported game behavior is inferred.
The caller supplies resolved hit events, total AD, and explicit targets.
"""
from dataclasses import dataclass, field
from math import isfinite
from typing import Optional

PATCH = "7.3g"
MODEL_STATUS = "modeled_partial"
SLOTS = ("P", "Q", "W", "E", "R")

# Historical model invariants, not current-patch facts. Keep distinct clocks
# separate even when their values coincide.
Q_MARK_COUNT = 4
Q_REPEAT_WEIGHT = .25
W_CHANNEL_MS = 4000
W_TICK_MS = 500
W_GUARD_MS = 500
W_MAX_TICKS = W_CHANNEL_MS // W_TICK_MS

class UnsupportedMechanic(ValueError):
    pass

def finite(value, name):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not isfinite(value):
        raise ValueError(name)
    return value

def nonnegative(value, name):
    if finite(value, name) < 0:
        raise ValueError(name)
    return value

def rank_value(values, rank):
    if type(rank) is not int or not 1 <= rank <= len(values):
        raise ValueError("invalid rank")
    return values[rank - 1]

def q_raw(rank, total_ad, marks=1):
    """One target, 1–4 marks, no critical strikes or external procs."""
    if type(marks) is not int or not 1 <= marks <= Q_MARK_COUNT:
        raise ValueError("marks")
    primary = rank_value((20, 60, 100, 140), rank) + .6 * nonnegative(total_ad, "total_ad")
    return primary * (1 + Q_REPEAT_WEIGHT * (marks - 1))

def p_raw(total_ad):
    return .5 * nonnegative(total_ad, "total_ad")

def e_raw(rank, bonus_ad):
    return rank_value((30, 35, 40, 45), rank) + .25 * nonnegative(bonus_ad, "bonus_ad")

def w_minimum_tick(rank, ap):
    """Inherited lower-bound formula only, not actual missing-HP-scaled heal."""
    return rank_value((20, 30, 40, 50), rank) + .125 * nonnegative(ap, "ap")

def r_attack_speed_bonus(rank):
    return rank_value((.30, .60, .90), rank)

@dataclass(frozen=True)
class Event:
    time_ms: int
    kind: str
    payload: dict = field(default_factory=dict)
    status: str = MODEL_STATUS

@dataclass
class YiState:
    total_ad: float
    bonus_ad: float
    ap: float = 0
    mana: float = 1000
    q_rank: int = 1
    w_rank: int = 1
    e_rank: int = 1
    r_rank: int = 1
    # Hypothesis: 3 prior stacks, fourth primary hit triggers, secondary grants 1.
    # Explicitly configurable for evidence-driven correction.
    passive_threshold: int = 3
    now: int = field(default=0, init=False)
    passive_stacks: int = field(default=0, init=False)
    passive_until: int = field(default=0, init=False)
    q_until: int = field(default=0, init=False)
    w_started: Optional[int] = field(default=None, init=False)
    w_until: int = field(default=0, init=False)
    w_guard_until: int = field(default=0, init=False)
    w_pause_effects: bool = field(default=False, init=False)
    w_ticks: int = field(default=0, init=False)
    e_until: int = field(default=0, init=False)
    r_until: int = field(default=0, init=False)
    ready_at: dict = field(default_factory=lambda: dict.fromkeys("QWER", 0), init=False)
    events: list = field(default_factory=list, init=False)
    q_marks: dict = field(default_factory=dict, init=False)
    q_profile_damage: dict = field(default_factory=dict, init=False)

    def __post_init__(self):
        for name in ("total_ad", "bonus_ad", "ap", "mana"):
            nonnegative(getattr(self, name), name)
        if self.bonus_ad > self.total_ad:
            raise ValueError("bonus_ad exceeds total_ad")
        for rank in (self.q_rank,self.w_rank,self.e_rank):
            rank_value((1,2,3,4),rank)
        if type(self.r_rank) is not int or not 0<=self.r_rank<=3:
            raise ValueError("invalid R rank")
        if type(self.passive_threshold) is not int or self.passive_threshold < 1:
            raise ValueError("passive_threshold")

    def emit(self, kind, **payload):
        event = Event(self.now, kind, payload)
        self.events.append(event)
        return event

    @property
    def untargetable(self):
        return self.now < self.q_until

    @property
    def channeling(self):
        return self.w_started is not None and self.now < self.w_until

    @property
    def e_active(self):
        return self.now < self.e_until

    @property
    def r_active(self):
        return self.now < self.r_until

    def _move_time(self,time_ms):
        # Secondary-source scenario: E/R active durations do not elapse while W channels.
        elapsed=time_ms-self.now
        if self.channeling and self.w_pause_effects:
            paused=min(elapsed,self.w_until-self.now)
            if self.e_active: self.e_until+=paused
            if self.r_active: self.r_until+=paused
        self.now=time_ms

    def advance(self, time_ms):
        if type(time_ms) is not int or time_ms < self.now:
            raise ValueError("time must be monotonic integer milliseconds")
        # Resolve scheduled events chronologically, then the caller's event.
        while True:
            deadlines = []
            if self.q_marks:
                deadlines.append(self.q_until)
            if self.w_started is not None:
                deadlines.append(self.w_started + (self.w_ticks + 1) * W_TICK_MS)
            if self.passive_stacks:
                deadlines.append(self.passive_until)
            if not (self.channeling and self.w_pause_effects):
                if self.e_until > self.now:
                    deadlines.append(self.e_until)
                if self.r_until > self.now:
                    deadlines.append(self.r_until)
            if not deadlines or min(deadlines) > time_ms:
                break
            self._move_time(min(deadlines))
            if self.q_marks and self.q_until == self.now:
                for target, marks in self.q_marks.items():
                    amount=self.q_profile_damage[target] if target in self.q_profile_damage else q_raw(self.q_rank, self.total_ad, marks)
                    self.emit("q_raw_damage", target=target, marks=marks, physical=amount,
                              profile="extended_scenario" if target in self.q_profile_damage else "legacy")
                self.q_marks.clear()
                self.q_profile_damage.clear()
                self.emit("q_end")
            if self.w_started is not None and self.w_started + (self.w_ticks + 1) * W_TICK_MS == self.now:
                self.w_ticks += 1
                self.emit("w_minimum_heal_tick", amount=w_minimum_tick(self.w_rank, self.ap),
                          lower_bound=True)
                if self.now == self.w_until:
                    self.w_started = None
                    self.w_pause_effects = False
                    self.emit("w_end", reason="completed")
            if self.passive_stacks and self.passive_until == self.now:
                self.passive_stacks = 0
                self.emit("p_expire")
            if self.e_until == self.now and self.e_until:
                self.e_until = 0
                self.emit("e_end")
            if self.r_until == self.now and self.r_until:
                self.r_until = 0
                self.emit("r_end")
        self._move_time(time_ms)

    def _cast(self, slot, cooldown_ms, cost):
        if self.untargetable or self.channeling:
            raise UnsupportedMechanic("cast while Q/W active not modeled")
        if self.now < self.ready_at[slot]:
            raise ValueError("cooldown")
        if self.mana < cost:
            raise ValueError("mana")
        self.mana -= cost
        self.ready_at[slot] = self.now + cooldown_ms
        self.emit("cast", slot=slot, mana_cost=cost,
                  cooldown_policy="provisional_start_on_cast")

    def cast_q(self, marks, *, target_kinds=None, critical_marks=None):
        if not isinstance(marks, dict) or not marks or any(not isinstance(t, str) or not t or type(n) is not int or n < 1 for t, n in marks.items()) or sum(marks.values()) != Q_MARK_COUNT:
            raise ValueError("explicit allocation of exactly four marks required")
        profile={}
        if target_kinds is not None or critical_marks is not None:
            from .profile import q_documented
            if not isinstance(target_kinds,dict) or set(target_kinds)!=set(marks):
                raise ValueError("explicit target kinds required")
            crits={} if critical_marks is None else critical_marks
            if not isinstance(crits,dict) or not set(crits)<=set(marks):
                raise ValueError("critical marks")
            profile={target:q_documented(self.q_rank,self.total_ad,count,target_kind=target_kinds[target],
                       critical_marks=crits.get(target,())) for target,count in marks.items()}
            for amount in profile.values(): nonnegative(amount,"Q profile damage")
        self._cast("Q", rank_value((17000,16000,15000,14000), self.q_rank),
                   rank_value((55,60,65,70), self.q_rank))
        self.q_marks = dict(sorted(marks.items()))
        self.q_profile_damage = profile
        self.q_until = self.now + 1000
        self.emit("q_start", marks=self.q_marks.copy())

    def cast_w(self, *, pause_effects=False):
        if type(pause_effects) is not bool:
            raise ValueError("pause_effects")
        self._cast("W", 25000, 50)
        self.w_pause_effects=pause_effects
        self.w_started, self.w_until, self.w_ticks = self.now, self.now + W_CHANNEL_MS, 0
        self.w_guard_until = self.now + W_GUARD_MS
        self.emit("w_start")

    def interrupt_w(self):
        if not self.channeling:
            return False
        self.w_started = None
        self.w_pause_effects = False
        self.emit("w_end", reason="interrupted")
        return True

    def w_reduction(self, *, damage_kind, origin, documented=False, extended=False):
        """Ordinary champion physical/magic; other damage origins remain open."""
        guard = documented and self.now < self.w_guard_until
        if not self.channeling and not guard:
            return 0.0
        if damage_kind not in ("physical","magic") or (origin!="champion" and not (extended and origin=="turret")):
            raise UnsupportedMechanic("W damage type or origin not modeled")
        if guard or self.now-self.w_started<W_GUARD_MS:
            reduction=.90
        elif documented:
            reduction=rank_value((.55,.60,.65,.70),self.w_rank)
        else:
            raise UnsupportedMechanic("W later reduction not established")
        return reduction*.5 if origin=="turret" else reduction

    def cast_e(self):
        # Null inherited cost is not proof of zero; no modeled resource debit.
        self._cast("E", rank_value((17000,16000,15000,14000), self.e_rank), 0)
        self.e_until = self.now + 5000
        self.emit("e_start", resource_cost_status="unknown_assumed_zero")

    def cast_r(self):
        if self.r_rank==0:
            raise ValueError("R not learned")
        self._cast("R", rank_value((70000,65000,60000), self.r_rank), 100)
        self.r_until = self.now + 7000
        self.emit("r_start", bonus_attack_speed=r_attack_speed_bonus(self.r_rank))

    def landed_auto(self, target, *, resolve_hit=None, secondary_retarget=None):
        """Resolved noncritical hit. No attack cadence, item procs, or hit validation."""
        if not isinstance(target, str) or not target:
            raise ValueError("target")
        if resolve_hit is not None and not callable(resolve_hit):
            raise ValueError("resolve_hit")
        if secondary_retarget is not None and not callable(secondary_retarget):
            raise ValueError("secondary_retarget")
        if self.untargetable or self.channeling:
            raise UnsupportedMechanic("auto while Q/W active not modeled")
        double = self.passive_stacks >= self.passive_threshold
        self.passive_stacks = 0 if double else self.passive_stacks + 1
        self.passive_until = self.now + 4000
        for secondary in ([False, True] if double else [False]):
            if secondary:
                self.passive_stacks = 1
            self.emit("auto_hit", target=target, secondary=secondary,
                      physical=p_raw(self.total_ad) if secondary else self.total_ad,
                      true=e_raw(self.e_rank, self.bonus_ad) if self.e_active else 0,
                      on_hit_candidate=True)
            if self.ready_at["Q"] > self.now:
                refund = min(1000, self.ready_at["Q"] - self.now)
                self.ready_at["Q"] -= refund
                self.emit("q_refund", amount_ms=refund, ready_at=self.ready_at["Q"],
                          policy="provisional_per_landed_hit")
            if resolve_hit is not None and not resolve_hit():
                if double and not secondary and secondary_retarget is not None:
                    alternative=secondary_retarget()
                    if alternative is not None:
                        if not isinstance(alternative,str) or not alternative or alternative==target:
                            raise ValueError("invalid secondary retarget")
                        self.emit("p_retarget",previous=target,target=alternative,policy="explicit_scenario_target")
                        target=alternative
                        continue
                break

    def takedown(self):
        if self.r_active:
            self.r_until += 7000
            self.emit("r_extend", until_ms=self.r_until, policy="provisional_additive")
        self.emit("takedown", basic_cooldown_reset="unmodeled")

    def crowd_control(self, kind):
        if kind not in ("slow", "hard"):
            raise UnsupportedMechanic("specific CC behavior not modeled")
        if self.untargetable:
            raise UnsupportedMechanic("Q does not imply immunity to all CC")
        if kind == "slow":
            self.emit("cc", kind_name=kind, outcome="immune" if self.r_active else "unmodeled")
        else:
            self.emit("cc", kind_name=kind, outcome="not_immune", duration="unmodeled")
            # Caller must explicitly interrupt W for an interrupting CC.
