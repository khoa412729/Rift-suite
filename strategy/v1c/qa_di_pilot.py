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


# Prematch-only comparator. No hypothetical combat readiness enters here.
# This is a review policy on top of actual rank output, not a rank engine.
def contribution_envelope(a, b, weight, groups):
    from math import isclose
    from itertools import product
    for z in (a,b):
        assert isclose(sum(z["parts"].values()),z["raw"],abs_tol=1e-7)
        assert isclose(sum(z["groups"].values()),z["fit"],abs_tol=1e-7)
        assert isclose(z["parts"]["utility"],weight/100*z["meta"]+(1-weight/100)*z["fit"],abs_tol=1e-7)
    margin = a["raw"]-b["raw"]
    differences = {g:(1-weight/100)*(a["groups"][g]-b["groups"][g]) for g in groups}
    fixed = margin-sum(differences.values())
    lo=fixed+sum(min(0,v) for v in differences.values())
    hi=fixed+sum(max(0,v) for v in differences.values())
    corners=[{"retained":list(g for g,flag in zip(groups,flags) if flag),
              "margin":fixed+sum(differences[g] for g,flag in zip(groups,flags) if flag)}
             for flags in product((False,True),repeat=len(groups))]
    assert isclose(lo,min(c["margin"] for c in corners),abs_tol=1e-7)
    assert isclose(hi,max(c["margin"] for c in corners),abs_tol=1e-7)
    assert lo-1e-7<=margin<=hi+1e-7
    return {"baselineMargin":margin,"componentDifferences":differences,
            "fixedOtherTerms":fixed,"lower":lo,"upper":hi,"corners":corners}

def review_pair(rows, pair, weight, groups, has_enemy):
    eligible=[n for n in pair if n in rows]
    if len(eligible)<2:
        return {"disposition":"ONLY_ELIGIBLE" if eligible else "NO_ELIGIBLE_PAIR",
                "shortlist":eligible,"envelope":None}
    a,b=(rows[n] for n in pair)
    env=contribution_envelope(a,b,weight,groups)
    if not has_enemy:
        status="UNKNOWN_CONTEXT"
        shortlist=sorted(pair)
    elif env["lower"]>1e-7 or env["upper"]< -1e-7:
        status="STABLE_UNDER_TESTED_COMPONENT_MASKS"
        shortlist=[pair[0] if env["lower"]>1e-7 else pair[1]]
        assert rows[shortlist[0]]["rank"]==min(a["rank"],b["rank"])
    else:
        status="REVIEW_BOTH"
        shortlist=sorted(pair)
    return {"disposition":status,"shortlist":shortlist,"envelope":env}

def run_prematch(page):
    fixture=json.loads((FIXTURE.parent/"di_prematch_review.json").read_text())
    assert fixture["patch"]=="7.3g"
    groups=fixture["groups"]
    output=[]
    js="""x=>{
        const other=opp(x.side),picks={};
        for(const [r,n] of Object.entries(x.allies))picks[x.side+(+r+1)]={n,r:+r};
        for(const [r,n] of Object.entries(x.enemies))picks[other+(+r+1)]={n,r:+r};
        S=validateState({...cp(DEFAULT),mode:'quick',side:x.side,role:x.role,
          depth:0,weight:x.weight,picks,bans:x.bans.map(n=>({n,s:other})),pool:x.pool,onlyPool:x.onlyPool,plans:{}});
        reindex();if(JSON.stringify(S.picks)!==JSON.stringify(picks))throw Error('fixture changed');
        const rs=draftCandidates106(S.picks,x.side+(x.role+1));
        const a=Object.values(x.allies),e=Object.values(x.enemies),rows={};
        for(const n of x.pair){
          const i=rs.findIndex(z=>z.n===n);if(i<0)continue;
          const z=rs[i],ctx={n,allyNames:a,enemyNames:e};
          rows[n]={rank:i+1,raw:z.rawScore,parts:z.parts,groups:z.groups,fit:z.fit,meta:z.meta,
            reasons:z.reasons,profile:{p:z.profile.p,k:z.profile.k,v:z.profile.v,mix:z.profile.mix},
            roleWeights:z.roleWeights,coverage:z.coverage,danger:z.danger.slice(0,3),
            specialist:specialistWindows1c(ctx),reviewed:reviewedFieldNotes1c(ctx).filter(t=>t.side==='own'),
            enemyPairs:e.map(foe=>({foe,positive:counter(n,foe),negative:counter(foe,n),
              forward:interaction(n,foe),reverse:interaction(foe,n)}))};
        }
        return {rows,legalCount:rs.length,top5:rs.slice(0,5).map(z=>z.n),
          list:rs.map(z=>[z.n,z.rawScore]),picks:cp(S.picks),bans:cp(S.bans)};
    }"""
    for case in fixture["cases"]:
        mirrored={}
        for side in ("B","R"):
            for weight in fixture["weights"]:
                x={**case,"side":side,"weight":weight,"bans":case.get("bans",[]),
                   "pool":case.get("pool",{}),"onlyPool":case.get("onlyPool",False)}
                before=page.evaluate(js,x)
                rows=before["rows"]
                candidate=review_pair(rows,case["pair"],weight,groups,bool(case["enemies"]))
                # Evidence on BOTH options; a missing claim cannot prove absence.
                for row in rows.values():
                    assert all(t["rankEffect"]=="none" for t in row["reviewed"]+row["specialist"])
                assert page.evaluate(js,x)==before
                assert set(candidate["shortlist"])<=set(rows)
                if case.get("bans"):
                    assert not any(n in rows for n in case["bans"])
                if case.get("onlyPool"):
                    assert set(rows)<=set(case["pool"])
                if not case["enemies"] and len(rows)==2:
                    assert candidate["disposition"]=="UNKNOWN_CONTEXT"
                if weight==100 and candidate["envelope"]:
                    assert all(abs(v)<1e-7 for v in candidate["envelope"]["componentDifferences"].values())
                row={"id":case["id"],"origin":case["origin"],"side":side,"weight":weight,
                     "role":case["role"],"pair":case["pair"],"allies":case["allies"],"enemies":case["enemies"],
                     "baselinePairWinner":min(rows,key=lambda n:rows[n]["rank"]) if rows else None,
                     "baselineTop5":before["top5"],"legalCount":before["legalCount"],
                     "rows":rows,"candidate":candidate,"runtimeUnchanged":True}
                # No side-specific conclusions for these mirrored quick fixtures.
                mirror={k:v for k,v in row.items() if k!="side"}
                if side=="B":mirrored[weight]=mirror
                else:assert mirrored[weight]==mirror,case["id"]
                output.append(row)
    from collections import Counter
    # Self-contained synthetic arithmetic negative controls (not gameplay evidence).
    def fake(raw,cs):
        return {"raw":raw,"parts":{"base":raw-sum(cs.values()),"utility":sum(cs.values())},
                "groups":cs,"fit":sum(cs.values()),"meta":0,"rank":1}
    a=fake(2,{"counter":4,"composition":0,"identity":0})
    b=fake(0,{"counter":0,"composition":0,"identity":0})
    z=contribution_envelope(a,b,0,groups)
    assert z["lower"]==-2 and z["upper"]==2
    assert review_pair({"a":a,"b":b},["a","b"],0,groups,True)["disposition"]=="REVIEW_BOTH"
    return {"status":"REVIEW_POLICY_TECHNICAL_ONLY","rankEffect":"none",
            "prematchOnly":True,"componentMaskScope":"Arithmetic sensitivity with other terms fixed; not causal removal, calibrated uncertainty or alternative rank scores.",
            "caseCount":len(fixture["cases"]),"observations":len(output),
            "dispositions":dict(Counter(x["candidate"]["disposition"] for x in output)),
            "rows":output}
