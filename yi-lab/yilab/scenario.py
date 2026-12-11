"""Replayable, isolated, patch-pinned scenario entrypoint, not a client oracle."""
import argparse
import hashlib
import json
from copy import deepcopy
from dataclasses import fields
from pathlib import Path
from .combat import Combat, Damage, Modifiers, Policy, Proc, Target
from .mechanics import YiState, PATCH
from .timing import TimedCombat, transaction

PROFILES={"legacy":(False,False),"documented":(True,False),"extended":(True,True)}

def canonical(value):
    return json.dumps(value,sort_keys=True,separators=(",",":"),allow_nan=False,ensure_ascii=False)

def keys(obj,required,optional=()):
    if not isinstance(obj,dict) or not set(required)<=set(obj) or not set(obj)<=set(required)|set(optional):
        raise ValueError("unexpected or missing scenario fields")

def construct(cls,obj,exclude=()):
    keys(obj,(),[f.name for f in fields(cls) if f.init and f.name not in exclude])
    return cls(**obj)

def _build(spec):
    keys(spec,("schema","game","patch","mode","profile","yi","targets","distances","actions"),
         ("self_target","policy","procs","outgoing","windup","reach"))
    if type(spec["schema"]) is not int or spec["schema"]!=1 or (spec["game"],spec["patch"],spec["mode"])!=("Wild Rift",PATCH,"ranked"):
        raise ValueError("scenario scope mismatch")
    name=spec["profile"]
    if not isinstance(name,str) or name not in PROFILES:
        raise ValueError("unknown profile")
    documented,extended=PROFILES[name]
    policy=spec.get("policy",{})
    keys(policy,(),[f.name for f in fields(Policy) if f.name not in ("documented_yi","extended_yi")])
    policy=dict(policy)
    # Riot 7.3 global baseline; legacy retains prior synthetic defaults.
    if documented:
        policy.setdefault("attack_speed_cap",3.0)
        policy.setdefault("crit_multiplier",2.0)
    if not isinstance(spec["targets"],dict) or not isinstance(spec["actions"],list):
        raise ValueError("targets or actions")
    procs=[]
    for p in spec.get("procs",[]):
        keys(p,("name","trigger","damage"),("cooldown_ms","current_hp_ratio","minimum","monster_cap","hp_sample"))
        procs.append(Proc(p["name"],p["trigger"],construct(Damage,p["damage"]),
                          **{k:v for k,v in p.items() if k not in ("name","trigger","damage")}))
    c=Combat(construct(YiState,spec["yi"]),{k:construct(Target,v) for k,v in sorted(spec["targets"].items())},
             Policy(documented_yi=documented,extended_yi=extended,**policy),tuple(procs),
             construct(Target,spec["self_target"]) if spec.get("self_target") is not None else None,
             construct(Modifiers,spec.get("outgoing",{})))
    t=TimedCombat(c,distances=spec["distances"],windup=spec.get("windup",.3),reach=spec.get("reach",175))
    return t

@transaction
def _apply(t,a):
    keys(a,("at","action"),("args",))
    t.advance(a["at"])
    op=a["action"]; args=a.get("args",{})
    if op=="cast":
        keys(args,("slot",),("marks","critical_marks"))
        args=dict(args)
        if "critical_marks" in args:
            if not isinstance(args["critical_marks"],dict) or any(not isinstance(v,list) for v in args["critical_marks"].values()):
                raise ValueError("critical marks must be arrays")
            args["critical_marks"]={k:tuple(v) for k,v in args["critical_marks"].items()}
        t.cast(**args)
    elif op=="attack":
        keys(args,("target",),("crit","secondary_crit","retarget")); t.start(**args)
    elif op=="distance":
        keys(args,("target","value")); t.distance(**args)
    elif op=="speed":
        keys(args,("value",)); t.speed(**args)
    elif op=="shield":
        keys(args,("target","name","amount","duration"),("kind","blocks_control")); t.grant_timed_shield(**args)
    elif op=="ally_hit":
        keys(args,("name","packet","duration"),("trigger","charges"))
        args=dict(args); args["packet"]=construct(Damage,args["packet"]); t.grant_ally_hit(**args)
    elif op=="resistance_debuff":
        keys(args,("target","name","kind","duration"),("flat","percent")); t.grant_resistance_debuff(**args)
    elif op=="ally_zone":
        keys(args,("name","kind","amount","duration","radius","distance")); t.grant_zone(**args)
    elif op=="zone_distance":
        keys(args,("name","distance")); t.zone_distance(**args)
    elif op=="ally_buff":
        keys(args,("name","kind","amount","duration")); t.grant_buff(**args)
    elif op=="ally_heal":
        keys(args,("amount",),("overheal_ratio","shield_name","shield_duration","shield_cap")); t.ally_heal(**args)
    elif op=="periodic_damage":
        keys(args,("name","target","packet","interval","ticks"))
        args=dict(args); args["packet"]=construct(Damage,args["packet"]); t.periodic_damage(**args)
    elif op=="periodic_heal":
        keys(args,("name","amount","interval","ticks")); t.periodic_heal(**args)
    elif op=="cleanse":
        keys(args,("kinds",)); t.cleanse(**args)
    elif op=="stack_mark":
        keys(args,("target","name","threshold","packet","duration"),("initial","trigger"))
        args=dict(args); args["packet"]=construct(Damage,args["packet"]); t.grant_stack_mark(**args)
    elif op=="resistance_buff":
        keys(args,("target","name","kind","amount","duration")); t.grant_resistance_buff(**args)
    elif op=="spell_shield":
        keys(args,("target","duration")); t.grant_spell_shield(**args)
    elif op=="directional":
        keys(args,("target","duration","reduction"),("source_side",)); t.grant_directional(**args)
    elif op=="directional_side":
        keys(args,("target","source_side")); t.directional_side(**args)
    elif op=="retaliation":
        keys(args,("target","packet","duration"))
        t.grant_retaliation(args["target"],construct(Damage,args["packet"]),args["duration"])
    elif op=="defense":
        keys(args,("target","kind","duration"),("floor",)); t.grant_defense(**args)
    elif op=="control":
        keys(args,("kind","duration"),("reduction",)); t.control(**args)
    elif op=="attack_guard":
        keys(args,("target","kind","duration")); t.grant_attack_guard(**args)
    elif op=="incoming":
        keys(args,("packet",),("origin","targeting","modifiers","hit_kind","source_side"))
        args=dict(args)
        args["packet"]=construct(Damage,args["packet"])
        if "modifiers" in args: args["modifiers"]=construct(Modifiers,args["modifiers"])
        t.incoming(**args)
    elif op in ("cancel","interrupt_w","takedown","advance"):
        keys(args,())
        if op=="cancel": t.cancel()
        elif op=="interrupt_w": t.interrupt_w()
        elif op=="takedown": t.takedown()
    else:
        raise ValueError("unknown action")
    t._c.validate_state()

class SimulationSession:
    """Supported interactive API; detached inputs/outputs, atomic timestamped actions.

    Not a security sandbox against deliberate Python private-attribute introspection.
    """
    __slots__=("__timed",)

    def __init__(self,config):
        keys(config,("schema","game","patch","mode","profile","yi","targets","distances"),
             ("self_target","policy","procs","outgoing","windup","reach"))
        spec=deepcopy(config)
        spec["actions"]=[]
        self.__timed=_build(spec)

    def apply(self,action):
        # Advancing time and acting are one transaction, including all pending hits.
        _apply(self.__timed,deepcopy(action))

    def snapshot(self):
        return self.__timed.snapshot()

def run_scenario(spec):
    if not isinstance(spec,dict) or not isinstance(spec.get("actions"),list):
        raise ValueError("scenario actions")
    config={k:v for k,v in spec.items() if k!="actions"}
    session=SimulationSession(config)
    for i,a in enumerate(spec["actions"]):
        try:
            session.apply(a)
        except (ValueError,TypeError,KeyError,OverflowError) as exc:
            raise ValueError(f"action {i}: {exc}") from exc
    name=spec["profile"]
    result=session.snapshot()
    return {"schema":1,"game":"Wild Rift","patch":PATCH,"mode":"ranked","profile":name,
            "input_sha256":hashlib.sha256(canonical(spec).encode()).hexdigest(),
            "status":"scenario_model","client_verified":False,"result":result,
            "result_sha256":hashlib.sha256(canonical(result).encode()).hexdigest()}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("scenario",type=Path)
    a=p.parse_args()
    try:
        result=run_scenario(json.loads(a.scenario.read_text(encoding="utf-8")))
        print(json.dumps(result,indent=2,allow_nan=False))
        return 0
    except (ValueError,TypeError,KeyError,OSError,OverflowError) as exc:
        print(json.dumps({"status":"invalid","error":str(exc)}))
        return 1

if __name__=="__main__":
    raise SystemExit(main())
