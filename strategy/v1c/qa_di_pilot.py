"""QA-only counterfactual advice comparator. No runtime import or rank policy.

Supplied facts represent explicit hypothetical post-draft conditions, not
inferred game state. Generic conjunction evaluation is not a combat simulator.
Existing Strat output is read as-is; we do not score its prose against a
manufactured target-selection oracle.
"""
from pathlib import Path
import json
from itertools import product

FIXTURE = Path(__file__).parent / "qa" / "di_pilot_conditions.json"

def evaluate(rule, facts):
    conditions = rule["requires"]
    # False dominates unknown; absence never means false.
    if any(k in facts and facts[k] is not None and
           (type(facts[k]) is not type(v) or facts[k] != v)
           for k, v in conditions.items()):
        result = "no"
    elif any(k not in facts or facts[k] is None for k in conditions):
        result = "unknown"
    else:
        result = "yes"
    return {"id": rule["id"], "status": result, "advice": rule[result]}

def run(page):
    fixture = json.loads(FIXTURE.read_text())
    assert fixture["patch"] == "7.3g" and len(fixture["pilots"]) == 4
    output = []
    truth_controls = 0
    for pilot in fixture["pilots"]:
        rules = pilot["rules"]
        # Exhaustive per-rule truth tables, including absent and explicit null.
        for rule in rules:
            keys = list(rule["requires"])
            wants = list(rule["requires"].values())
            for marks in product(("match","mismatch","missing","null"), repeat=len(keys)):
                facts = {}
                for k, v, mark in zip(keys,wants,marks):
                    if mark == "match": facts[k] = v
                    elif mark == "mismatch": facts[k] = not v if isinstance(v,bool) else "__other__"
                    elif mark == "null": facts[k] = None
                expected = "no" if "mismatch" in marks else ("unknown" if "missing" in marks or "null" in marks else "yes")
                assert evaluate(rule,facts)["status"] == expected
                truth_controls += 1
        for side in ("B","R"):
            other = "R" if side == "B" else "B"
            role = pilot["role"]
            picks = {side+str(role+1):{"n":pilot["champion"],"r":role}}
            picks.update({side+str(int(k)+1):{"n":n,"r":int(k)} for k,n in pilot["allies"].items()})
            picks.update({other+str(int(k)+1):{"n":n,"r":int(k)} for k,n in pilot["enemies"].items()})
            state = {"mode":"quick","side":side,"role":role,"depth":0,"picks":picks}
            js = """x=>{S=validateState({...cp(DEFAULT),...x});reindex();
              if(JSON.stringify(S.picks)!==JSON.stringify(x.picks))throw Error('fixture changed');
              const d=stratDecision108();
              return {own:d.c.n,mission:d.q.mission,fight:d.q.late,threats:d.q.threats,
                specialist:specialistWindows1c(d.c),brief:stratBrief(),order:d.order,
                archetype:d.archetype,picks:cp(S.picks)};}"""
            before = page.evaluate(js,state)
            assert before["own"] == pilot["champion"]
            assert before["specialist"], pilot["champion"]
            cases = []
            for case in pilot["cases"]:
                candidate = [evaluate(rule,case["facts"]) for rule in rules]
                assert [x["status"] for x in candidate] == case["expected"],case["id"]
                # No browser injection of hypothetical state, no mutation or rank delta.
                assert page.evaluate(js,state) == before
                cases.append({"id":case["id"],"facts":case["facts"],"candidate":candidate})
            unknown = next(x for x in cases if x["id"] == "unknown")
            assert all(x["status"] == "unknown" for x in unknown["candidate"])
            assert len({tuple(y["status"] for y in x["candidate"]) for x in cases}) > 1
            output.append({"champion":pilot["champion"],"side":side,
                           "source":pilot["source"],"atoms":pilot["atoms"],
                           "baseline":{k:v for k,v in before.items() if k!="brief"},
                           "cases":cases,"runtimeUnchanged":True})
    return {"status":"CONDITIONAL_SHADOW_QA_ONLY","clientVerified":False,
            "rankEffect":"none","truthControls":truth_controls,
            "matchedCases":sum(len(x["cases"]) for x in output),
            "draftContexts":len(output),"rows":output,
            "scope":"Supplied hypothetical facts, not observed readiness; software controls only; baseline already includes conditional advice; no superiority score"}
