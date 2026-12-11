"""Bounded, offline M5 research optimizer. No current legality or game oracle."""
import argparse
import json
from itertools import combinations
from math import ceil, isfinite
from pathlib import Path

from .mechanics import PATCH
from .scenario import SimulationSession, run_scenario
from .serialization import canonical, digest
from .historical_r2 import PIN, load_items, model_inputs, stat_value

DOCUMENTARY_BASELINE = "a48bcf0c22c7a74b3be2553db8097364c6d6c096"
POOLS = {
    "components": ("Long Sword", "Dagger", "Ruby Crystal", "Cloth Armor",
                   "Null-Magic Mantle", "Pickaxe", "B. F. Sword", "Recurve Bow"),
    "finished_static": ("Blade of the Ruined King", "Wit's End", "Death's Dance",
                        "Trinity Force", "Guinsoo's Rageblade", "Terminus",
                        "Black Cleaver", "Experimental Hexplate"),
}
MODELED_STATS = {"ad", "as", "hp", "armor", "mr", "ap", "mana", "haste", "lifesteal"}
# Historical conflict guard for the explicitly supported finished pool, not live legality.
EXCLUDED_PAIRS = (frozenset(("Black Cleaver", "Terminus")),)
MAX_CANDIDATES = 100
LIMITATIONS = [
    "Pinned 7.3g reference only; Core 7.3h documentary acceptance is not runtime admission.",
    "Finished-item passives, actives, stack effects and purchase/upgrade timing are omitted.",
    "No crit items, runes, summoner spells, boots, named champion interactions or actual shop legality.",
    "P/E/R and attack timing use existing extended model hypotheses; E passive AD not added.",
    "AS growth uses inherited weighted level growth as a declared assumption.",
    "Continuous target access, deterministic noncritical attacks; no autonomous Q/W rotation.",
    "Defensive probe is a separate fixed incoming packet without W or item passives.",
    "Ranking is only within the supplied pool, budgets and scenario projection; no global optimum.",
]

def number(value, name, lo=0, hi=1000000):
    if type(value) not in (int, float) or not isfinite(value) or not lo <= value <= hi:
        raise ValueError(name)
    return value

def integer(value, name, lo, hi):
    if type(value) is not int or not lo <= value <= hi:
        raise ValueError(name)
    return value

def request(spec):
    required = {"schema", "patch", "lane", "pool", "budgets", "max_items", "level",
                "e_rank", "r_rank", "targets", "burst_ms", "duration_ms", "incoming"}
    if not isinstance(spec, dict) or set(spec) != required or type(spec["schema"]) is not int or spec["schema"] != 1 or spec["patch"] != PATCH:
        raise ValueError("optimizer schema/patch")
    lane = spec["lane"]
    if lane not in POOLS:
        raise ValueError("unknown lane")
    pool = spec["pool"]
    if not isinstance(pool, list) or not pool or any(type(i) is not str or i not in POOLS[lane] for i in pool) or len(set(pool)) != len(pool):
        raise ValueError("unsupported or duplicate pool item")
    budgets = spec["budgets"]
    if not isinstance(budgets, list) or not 1 <= len(budgets) <= 8:
        raise ValueError("budgets")
    for b in budgets:
        integer(b, "budget", 0, 30000)
    if len(set(budgets)) != len(budgets):
        raise ValueError("duplicate budgets")
    integer(spec["max_items"], "max_items", 1, 6)
    level = integer(spec["level"], "level", 1, 15)
    # Fixed experiment ranks, not skill-order recommendations. Existing engine
    # requires learned E, so use 3+; level gates below are conservative.
    integer(spec["e_rank"], "e_rank", 1, min(4, 1 + (level-1)//2))
    integer(spec["r_rank"], "r_rank", 0, sum(level >= l for l in (5, 9, 13)))
    if level < 3:
        raise ValueError("level below supported experiment")
    duration = integer(spec["duration_ms"], "duration", 1000, 6000)
    integer(spec["burst_ms"], "burst", 100, duration)
    targets = spec["targets"]
    if not isinstance(targets, dict) or not 1 <= len(targets) <= 4:
        raise ValueError("targets")
    for name, t in targets.items():
        if not isinstance(name, str) or not name or not isinstance(t, dict) or set(t) != {"max_hp", "armor", "mr"}:
            raise ValueError("target")
        number(t["max_hp"], "target hp", 1, 100000)
        for k in ("armor", "mr"):
            number(t[k], k, -100, 1000)
    incoming = spec["incoming"]
    if not isinstance(incoming, dict) or set(incoming) != {"physical", "magic", "true"}:
        raise ValueError("incoming")
    for v in incoming.values():
        number(v, "incoming", 0, 100000)
    return spec

def aggregate(names, items):
    stats = dict.fromkeys(MODELED_STATS, 0)
    omitted = {}
    cost = 0
    for name in names:
        row = items[name]
        cost += integer(row["gold"], "item gold", 1, 30000)
        for k, v in row["stats"].items():
            number(v, "item stat")
            if k in stats:
                stats[k] += v
            else:
                omitted.setdefault(name, []).append("stat:" + k)
        if row.get("effect"):
            omitted.setdefault(name, []).append("item_effect")
    return cost, stats, omitted

def config(spec, stats, target, model=None):
    model = model_inputs() if model is None else model
    level = spec["level"]
    conditions = {"level": level, "unmodified": True}
    base = lambda name: stat_value(model["stats"], "stat_" + name, conditions)
    growth = model["stats"]["growth"]
    as_ref = model["attack_speed"]
    # Item AS/lifesteal fields in the pinned pack are percentage points.
    speed = as_ref["base"] + as_ref["ratio"] * (as_ref["bonus"] +
            as_ref["growth"] * sum(growth[:level]) + stats["as"]/100)
    return {"schema": 1, "game": "Wild Rift", "patch": PATCH, "mode": "ranked",
            "profile": "extended",
            "yi": {"total_ad": base("ad") + stats["ad"], "bonus_ad": stats["ad"],
                   "ap": stats["ap"], "mana": base("mana") + stats["mana"],
                   "e_rank": spec["e_rank"], "r_rank": spec["r_rank"]},
            "targets": {"dummy": target}, "distances": {"dummy": 100},
            "self_target": {"max_hp": base("hp") + stats["hp"],
                            "armor": base("armor") + stats["armor"],
                            "mr": base("mr") + stats["mr"]},
            "policy": {"attack_speed": speed, "attack_speed_ratio": as_ref["ratio"],
                       "haste": stats["haste"], "lifesteal": stats["lifesteal"]/100}}

def attack_window(spec, cfg):
    session = SimulationSession(cfg)
    actions = []
    def act(at, op, **args):
        a = {"at": at, "action": op, "args": args}
        session.apply(a)
        actions.append(a)
    act(0, "cast", slot="E")
    if spec["r_rank"]:
        act(0, "cast", slot="R")
    now = 0
    burst = None
    end = spec["duration_ms"]
    while now < end:
        s = session.snapshot()
        if "dummy" in s["attackable_targets"]:
            act(now, "attack", target="dummy")
            s = session.snapshot()
        boundary = spec["burst_ms"] if burst is None else end
        # Advance by at most one attack cycle, splitting exactly at the burst
        # boundary. No attack is issued at the end of the measurement window.
        if s["summary"]["targets"]["dummy"] <= 0:
            step = boundary
        else:
            step = min(boundary, now + max(1, ceil((1-s["progress"])*1000/s["effective_attack_speed"])))
        act(step, "advance")
        now = step
        if now == spec["burst_ms"]:
            burst = session.snapshot()["summary"]["damage"]
    s = session.snapshot()
    damage = s["summary"]["damage"]
    hits = [x for x in s["trace"] if x["kind"] == "damage" and x.get("source_kind") == "primary_auto"]
    result = {"burst_hp_damage": burst, "hp_damage": damage, "dps": damage*1000/end,
            "landed_primary_packets": len(hits), "target_defeated": s["summary"]["targets"]["dummy"] <= 0,
            "input_sha256": digest({**cfg, "actions": actions}), "result_sha256": digest(s)}
    if cfg.get("procs"):
        result["conditional_proc_damage"] = {p["name"]: sum(x["actual"] for x in s["trace"] if x["kind"] == "damage" and x["source_kind"] == "synthetic_proc" and x["source"] == p["name"]) for p in cfg["procs"]}
    return result

def defense(spec, cfg):
    rep = run_scenario({**cfg, "actions": [{"at": 0, "action": "incoming",
                                            "args": {"packet": spec["incoming"]}}]})
    s = rep["result"]["summary"]
    hp = cfg["self_target"]["max_hp"]
    return {"max_hp": hp, "remaining_hp": s["yi_hp"], "remaining_fraction": s["yi_hp"]/hp,
            "incoming_hp_damage": s["incoming_hp_damage"],
            "input_sha256": rep["input_sha256"], "result_sha256": rep["result_sha256"]}

def rank_rows(rows, target):
    # Explicit independent objectives. Ties prefer cheaper, then stable IDs.
    def top(metric, direction=-1):
        return [r["id"] for r in sorted(rows, key=lambda r: (direction*r["targets"][target][metric], r["gold"], r["id"]))]
    return {"dps": top("dps"), "burst": top("burst_hp_damage"),
            "survival_hp": [r["id"] for r in sorted(rows, key=lambda r: (-r["defense"]["remaining_hp"], r["gold"], r["id"]))],
            "incremental_damage_per_gold": [r["id"] for r in sorted(
                (z for z in rows if z["gold"] > 0),
                key=lambda r: (-r["targets"][target]["incremental_damage_per_gold"], r["gold"], r["id"]))]}

def optimize(spec):
    spec = request(spec)
    return _optimize(spec, model_inputs())

def _optimize(spec, model, procs_by_item=None, fixed_by_item=None):
    items = model["items"]
    procs_by_item = procs_by_item or {}
    fixed_by_item = fixed_by_item or {}
    pool = sorted(spec["pool"])
    candidates = []
    excluded = {"historical_conflict": 0, "over_budget": 0}
    for count in range(1, min(spec["max_items"], len(pool))+1):
        for names in combinations(pool, count):
            if any(pair <= set(names) for pair in EXCLUDED_PAIRS):
                excluded["historical_conflict"] += 1
                continue
            if sum(items[n]["gold"] for n in names) > max(spec["budgets"]):
                excluded["over_budget"] += 1
                continue
            candidates.append(names)
    if len(candidates) > MAX_CANDIDATES:
        raise ValueError("candidate limit; narrow pool, slots or budget")
    rows = []
    for names in [(), *candidates]:
        cost, stats, omitted = aggregate(names, items)
        def configured(target):
            cfg=config(spec,stats,target,model)
            for n in names:
                fixed=fixed_by_item.get(n)
                if fixed:
                    if fixed["penetration"]:
                        cfg["outgoing"]={"armor_pen_pct":fixed["penetration"],"magic_pen_pct":fixed["penetration"]}
                    if fixed["resistance"]:
                        for field in ("armor","mr"):
                            cfg["self_target"][field]+=fixed["resistance"]
            return cfg
        targets = {}
        for label, target in sorted(spec["targets"].items()):
            cfg = configured(target)
            procs = [procs_by_item[n] for n in names if n in procs_by_item]
            if procs:
                cfg["procs"] = procs
            targets[label] = attack_window(spec, cfg)
            if procs:
                # Item effect is partial; never remove the omission entirely.
                for n in names:
                    if n in procs_by_item:
                        omitted[n] = [x for x in omitted.get(n, []) if x != "item_effect"] + ["remaining_item_effects"]
        d = defense(spec, configured(next(iter(spec["targets"].values()))))
        rows.append({"id": " + ".join(names) or "no_items", "items": list(names),
                     "gold": cost, "modeled_stats": stats, "omitted": omitted,
                     "current_legal": None, "targets": targets, "defense": d})
    base = rows[0]
    for row in rows:
        for label, result in row["targets"].items():
            result["incremental_damage_per_gold"] = (
                (result["hp_damage"] - base["targets"][label]["hp_damage"])/row["gold"]
                if row["gold"] else None)
    budgets = {}
    for b in sorted(spec["budgets"]):
        eligible = [row for row in rows if row["gold"] <= b]
        budgets[str(b)] = {"eligible": len(eligible), "rankings":
                           {label: rank_rows(eligible, label) for label in sorted(spec["targets"])}}
    return {"schema": 1, "status": "bounded_static_projection", "patch": PATCH,
            "game": "Wild Rift", "client_verified": False, "release_admitted": False,
            "pin": PIN, "documentary_baseline": DOCUMENTARY_BASELINE,
            "input_sha256": digest(spec), "lane": spec["lane"],
            "limitations": LIMITATIONS.copy(), "candidate_count": len(candidates),
            "excluded": excluded, "rows": rows, "budgets": budgets}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("request", type=Path)
    parser.add_argument("--conditional-core", action="store_true", help="Explicit mixed-version internal sensitivity experiment")
    parser.add_argument("--stacked-core", action="store_true", help="Opt-in historical stack sensitivity; includes conditional on-hit")
    parser.add_argument("--core-reference", action="store_true", help="Attach documentary references only; do not change simulation")
    args = parser.parse_args()
    try:
        spec = json.loads(args.request.read_text(encoding="utf-8"))
        if args.conditional_core or args.stacked_core:
            if args.core_reference or (args.conditional_core and args.stacked_core):
                raise ValueError("conditional experiment already includes Core evidence")
            from .conditional_core import optimize_core
            report = optimize_core(spec, stacked=args.stacked_core)
        else:
            report = optimize(spec)
        if args.core_reference:
            from .core_reference import query
            report["core_reference"] = query("build", items=spec["pool"])
        print(json.dumps(report, indent=2, allow_nan=False, sort_keys=True))
        return 0
    except (ValueError, TypeError, KeyError, OSError, OverflowError) as exc:
        print(json.dumps({"status": "invalid", "error": str(exc)}))
        return 1

if __name__ == "__main__":
    raise SystemExit(main())
