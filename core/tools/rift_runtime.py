"""Rift workload executor: deterministic, receipt-based documentary QA.
No scheduler, credentials, gameplay admission, or canonical data write.
Run from core: python -m tools.rift_runtime --out out/rift-runtime.json
"""
import argparse
from collections import Counter
import hashlib
from itertools import combinations
import json
import math
import os
from pathlib import Path
import subprocess
import tempfile

from tools.check_research_batch import ROOT

INPUTS = ("management/backlog.json",
          "evidence/owner_client_tooltip_intake_2026-12-10.json",
          "evidence/owner_client_tooltip_intake_2026-12-11_items2.json",
          "evidence/owner_client_tooltip_intake_2026-12-11_items3.json")
VERSION = "0.2.0"
# Explicitly reviewed conditional operations, not a generic expression evaluator.
# Values are always read from original captures; no copied coefficients.
RULES = [
  [
    "item:blade-of-the-ruined-king",
    [
      "slow_fraction"
    ],
    "remaining",
    [
      100
    ],
    "Nominal remaining speed, before movement rules; eligible slow already supplied."
  ],
  [
    "item:boots-of-mana",
    [
      "manaless_base_health_regeneration_bonus_fraction"
    ],
    "increase",
    [
      10
    ],
    "Manaless branch, nominal base regeneration only."
  ],
  [
    "item:bramble-vest",
    [
      "grievous_wounds_fraction"
    ],
    "remaining",
    [
      100
    ],
    "Single eligible wounds modifier only."
  ],
  [
    "item:chempunk-chainsword",
    [
      "grievous_wounds_fraction"
    ],
    "remaining",
    [
      100
    ],
    "Single eligible wounds modifier only."
  ],
  [
    "item:executioner-s-calling",
    [
      "grievous_wounds_fraction"
    ],
    "remaining",
    [
      100
    ],
    "Single eligible wounds modifier only."
  ],
  [
    "item:morellonomicon",
    [
      "grievous_wounds_fraction"
    ],
    "remaining",
    [
      100
    ],
    "Single eligible wounds modifier only."
  ],
  [
    "item:mortal-reminder",
    [
      "grievous_wounds_fraction"
    ],
    "remaining",
    [
      100
    ],
    "Single eligible wounds modifier only."
  ],
  [
    "item:oblivion-orb",
    [
      "grievous_wounds_fraction"
    ],
    "remaining",
    [
      100
    ],
    "Single eligible wounds modifier only."
  ],
  [
    "item:thornmail",
    [
      "grievous_wounds_fraction"
    ],
    "remaining",
    [
      100
    ],
    "Single eligible wounds modifier only; retaliation independent."
  ],
  [
    "item:cosmic-drive",
    [
      "move_speed_flat"
    ],
    "add",
    [
      350
    ],
    "Flat speed before cap and stacking."
  ],
  [
    "item:death-s-dance",
    [
      "heal_bonus_ad_fraction"
    ],
    "scale",
    [
      100
    ],
    "Eligible heal with supplied bonus AD; no debt reset or modifiers."
  ],
  [
    "item:diadem-of-songs",
    [
      "ability_mana_spent_refund_fraction"
    ],
    "scale",
    [
      100
    ],
    "Eligible mana spend only; tick order unresolved."
  ],
  [
    "item:eclipse",
    [
      "physical_target_max_hp_fraction",
      "ranged_fraction"
    ],
    "scale_each",
    [
      2000
    ],
    "Separate raw damage branches; no mitigation or target cap."
  ],
  [
    "item:frozen-heart",
    [
      "attack_speed_reduction_fraction"
    ],
    "remaining",
    [
      1
    ],
    "Nominal supplied attack speed; stacking and AS rules unresolved."
  ],
  [
    "item:heartsteel",
    [
      "permanent_max_hp_gain_fraction_of_damage_dealt"
    ],
    "scale",
    [
      200
    ],
    "Given damage dealt; not raw packet or pre/post mitigation selection."
  ],
  [
    "item:hollow-radiance",
    [
      "burn_magic_per_second_flat_range",
      "burn_magic_per_second_bonus_hp_fraction"
    ],
    "endpoints_plus",
    [
      1000
    ],
    "Raw tick endpoints; no interpolation or target multiplier."
  ],
  [
    "item:iceborn-gauntlet",
    [
      "slow_fraction"
    ],
    "remaining",
    [
      100
    ],
    "Nominal remaining speed; no movement cap or overlap."
  ],
  [
    "item:imperial-mandate",
    [
      "damage_taken_amplification_fraction"
    ],
    "increase",
    [
      100
    ],
    "Given eligible damage and one active mark; no triggering hit or multi-owner order."
  ],
  [
    "item:liandry-s-torment",
    [
      "damage_increase_cap_fraction"
    ],
    "increase",
    [
      100
    ],
    "Nominal full cap branch only."
  ],
  [
    "item:lord-dominik-s-regard",
    [
      "max_damage_bonus_fraction",
      "target_bonus_hp_at_max"
    ],
    "max_endpoint",
    [
      100
    ],
    "Only the stated max endpoint; no interpolation or damage class inferred."
  ],
  [
    "item:sheen",
    [
      "bonus_physical_damage_base_ad_ratio"
    ],
    "scale",
    [
      100
    ],
    "Raw eligible Spellblade with supplied base AD."
  ],
  [
    "item:spellslinger-s-shoes",
    [
      "manaless_base_health_regeneration_bonus_fraction"
    ],
    "increase",
    [
      10
    ],
    "Manaless branch only."
  ],
  [
    "item:stormsurge",
    [
      "move_speed_bonus_fraction"
    ],
    "scale",
    [
      350
    ],
    "Nominal speed increment; not final speed."
  ],
  [
    "item:sundered-sky",
    [
      "critical_damage_multiplier"
    ],
    "scale",
    [
      100
    ],
    "Raw nominal critical packet, no crit interaction."
  ],
  [
    "item:winter-s-approach",
    [
      "mana_per_trigger"
    ],
    "scale",
    [
      3
    ],
    "Given eligible trigger count; no cap, cooldown or transform rule."
  ],
  [
    "item:yun-tal-wildarrows",
    [
      "flurry_attack_speed_fraction"
    ],
    "scale",
    [
      1
    ],
    "Nominal attack-speed increment; no overlap or cap."
  ],
  [
    "item:spear-of-shojin",
    [
      "champion_ability_and_passive_damage_bonus_per_stack_fraction"
    ],
    "scale",
    [
      2
    ],
    "Nominal two stack increment only; no max cap or eligible class selection."
  ],
  [
    "item:statikk-shiv",
    [
      "basic_attack_extra_energize_stacks"
    ],
    "scale",
    [
      3
    ],
    "Nominal three eligible attacks; no threshold or overflow rule."
  ]
]

def digest(data):
    return hashlib.sha256(data).hexdigest()

def canonical(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False).encode("utf-8")

def snapshot(root=ROOT):
    raw = {p: (root / p).read_bytes() for p in INPUTS}
    hashes = {p: digest(v) for p, v in raw.items()}
    # No shared persistent source cache. Capture each input once per invocation.
    return {p: json.loads(v) for p, v in raw.items()}, hashes

def phase(data):
    return data[INPUTS[0]]["active_development"]["map_elements_phase"]

def pair(a, b):
    if a == b:
        raise ValueError("self pair")
    return tuple(sorted((a, b)))

def map_inventory(data):
    p = phase(data)
    groups = [r["id"] for r in p["owner_rows"]]
    if len(groups) != len(set(groups)):
        raise ValueError("duplicate map group")
    all_pairs = {pair(a,b) for a,b in combinations(groups,2)}
    covered = {pair(a,b) for r in p["interaction_cases"] for a,b in combinations(r["map_groups"],2)}
    for rows in (p["deep_interaction_followup"]["map_pair_review"]["cases"],
                 p["deep_component_readthrough"]["map_cases"],
                 p["map_actor_formula_followup"]["map_cases"]):
        covered.update(pair(a,b) for r in rows for a,b in r["pairs"])
    if not covered <= all_pairs:
        raise ValueError("unknown map identity")
    families = {g: k for k, gs in p["deep_interaction_followup"]["map_pair_review"]["families"].items() for g in gs}
    if set(families) != set(groups):
        raise ValueError("family partition mismatch")
    remaining = []
    counts = Counter()
    for a,b in sorted(all_pairs-covered):
        kind = ("guide_context" if "guide" in (families[a],families[b]) else
                "same_family" if families[a]==families[b] else "cross_family")
        remaining.append({"pair":[a,b],"routing":kind})
        counts[kind] += 1
    return {"nominal":len(all_pairs),"named_contexts":len(covered),"remaining":len(remaining),
            "remaining_by_family":dict(counts),"queue":remaining,
            "limit":"Navigation only; same-family and guide labels are not applicability decisions."}

def compute(op, p, x):
    def finite(v):
        if isinstance(v,list):
            return bool(v) and all(finite(a) for a in v)
        return type(v) in (int,float) and math.isfinite(v)
    if not all(finite(v) for v in p+x):
        raise ValueError("nonnumeric or nonfinite source")
    if op == "remaining": return x[0]*(1-p[0])
    if op == "increase": return x[0]*(1+p[0])
    if op == "scale": return x[0]*p[0]
    if op == "add": return x[0]+p[0]
    if op == "scale_each": return [v*x[0] for v in p]
    if op == "endpoints_plus": return [v+p[1]*x[0] for v in p[0]]
    if op == "max_endpoint": return [p[1],x[0]*(1+p[0])]
    raise ValueError("unknown operation")

def numeric_probes(data):
    p = phase(data)
    deep = p["deep_component_readthrough"]
    residual = {}
    for r in deep["item_residual_readthrough"]["rows"]:
        for k in r["categories"].get("numeric_parameter",[]):
            loc = (r["folder"],r["index"],k)
            if loc in residual:
                raise ValueError("duplicate residual pointer")
            residual[loc] = r["id"]
    prior = {(r["folder"],r["index"],k)
             for rows in (deep["item_formula_probes"]["rows"],p["numeric_residual_formula_followup"]["rows"])
             for r in rows for k in r["keys"]}
    prior.update(tuple(loc) for row in p.get("runtime_numeric_followup",{}).get("rows",[]) for loc in row["pointers"])
    unused = set(residual)-prior
    by_identity = {}
    for loc in sorted(unused):
        by_identity.setdefault((residual[loc],loc[2]),[]).append(loc)
    files = next(f["files"] for f in data[INPUTS[1]]["folders"] if f["name"]=="Items")
    obs = {n:data[INPUTS[n]]["observations"] for n in (2,3)}
    seen, results, review = set(), [], []
    for entity, keys, op, x, limit in RULES:
        matches = [by_identity.get((entity,k),[]) for k in keys]
        if any(len(m)!=1 for m in matches):
            # A changed backlog may already cover a field or introduce ambiguous
            # evidence. Keep that row unexecuted, continue independent work.
            review.append({"entity":entity,"keys":keys,"reason":"missing_or_ambiguous_unused_pointer"})
            continue
        locs = [m[0] for m in matches]
        if seen.intersection(locs):
            raise ValueError("duplicate runtime read")
        values = []
        for n,i,k in locs:
            facts = files[i]["sample"]["facts"] if n==1 else obs[n][i]["effect"]
            if n!=1 and obs[n][i]["identity_candidate"]["entity_id"]!=entity:
                raise ValueError("source identity mismatch")
            values.append(facts[k])
        result = compute(op,values,x)
        seen.update(locs)
        results.append({"entity":entity,"pointers":[list(v) for v in locs],"operation":op,
                        "inputs":x,"output":result,"limit":limit,"current_admission":False})
    queue = [{"entity":residual[loc],"pointer":list(loc)} for loc in sorted(unused-seen)]
    return {"numeric_universe":len(residual),"prior_read":len(set(residual)&prior),
            "additional_read":len(seen),"remaining":len(queue),"probes":results,
            "unexecuted_rules":review,"queue":queue,
            "limit":"Distinct from previous deep and integrated runtime probe sets only; may overlap other Core formulas or static traces. Candidate arithmetic, not gameplay."}

def source_queue(data):
    rows = data[INPUTS[0]]["active_development"]["client_tooltip_intake"]["unified_item_qa"]["source_limit_followup"]["rows"]
    accepted = {"reference_addressed","community_reference_addressed"}
    queue = [{"entity":r["entity_id"],"pointer":r["pointer"],"state":r["state"],"remaining":r["remaining"]}
             for r in rows if r["state"] not in accepted]
    return {"total":len(rows),"by_state":dict(Counter(r["state"] for r in rows)),
            "incomplete":len(queue),"queue":queue,"limit":"Source disposition preserved; no new source retrieval or admission."}

JOBS = {"map_inventory":map_inventory,"numeric_probes":numeric_probes,"source_queue":source_queue}

def atomic_write(path, receipt):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False,mode="wb") as f:
        tmp = Path(f.name)
        try:
            f.write(canonical(receipt)+b"\n")
            f.flush()
            os.fsync(f.fileno())
        except BaseException:
            tmp.unlink(missing_ok=True)
            raise
    try:
        os.replace(tmp,path)
    finally:
        tmp.unlink(missing_ok=True)

def execute(data, hashes, head, out, jobs=None):
    # Receipt reuse is local to a pinned immutable input snapshot and exact code.
    jobs = JOBS if jobs is None else jobs
    code = digest(Path(__file__).read_bytes())
    fingerprint = digest(canonical({"head":head,"inputs":hashes,"code":code,"jobs":list(jobs)}))
    try:
        old = json.loads(Path(out).read_text(encoding="utf-8"))
    except (OSError,ValueError):
        old = {}
    receipt = {"schema":1,"runtime":VERSION,"head":head,"inputs":hashes,"code_sha256":code,
               "fingerprint":fingerprint,"state":"RUNNING","jobs":{},
               "current_admission":False,"gameplay_verified":False}
    if isinstance(old,dict) and old.get("fingerprint")==fingerprint and isinstance(old.get("jobs"),dict):
        for name,row in old["jobs"].items():
            if (name in jobs and isinstance(row,dict) and row.get("state")=="PASS"
                    and "result" in row and row.get("result_sha256")==digest(canonical(row["result"]))):
                receipt["jobs"][name]=row
    atomic_write(out,receipt)
    for name,fn in jobs.items():
        if name in receipt["jobs"]:
            continue
        try:
            result=fn(data)
            row={"state":"PASS","result":result,"result_sha256":digest(canonical(result))}
        except Exception as e:
            row={"state":"ERROR","error":type(e).__name__+": "+str(e)}
        receipt["jobs"][name]=row
        atomic_write(out,receipt)
    receipt["state"]="PASS" if all(r["state"]=="PASS" for r in receipt["jobs"].values()) else "ERROR"
    atomic_write(out,receipt)
    return receipt

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out",required=True,type=Path)
    args=parser.parse_args()
    head=subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip()
    data,hashes=snapshot()
    result=execute(data,hashes,head,args.out)
    print(json.dumps({"head":head,"state":result["state"],"jobs":{k:v["state"] for k,v in result["jobs"].items()}},sort_keys=True))
    raise SystemExit(0 if result["state"]=="PASS" else 1)

if __name__=="__main__":
    main()
