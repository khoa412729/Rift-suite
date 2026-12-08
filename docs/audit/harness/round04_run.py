"""Audit-only Round 04 vectors. Executes native helpers and supported Yi scenario; no authoring changes."""
import copy,json,sys,subprocess,hashlib,os
from pathlib import Path
from collections import Counter
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
PACK=HERE/"round04_vectors.json"
sys.path[:0]=[str(ROOT/"yi-lab"),str(ROOT/"strategy/v1c")]
from yilab.combat import Target,TimedShield,Damage
from yilab.scenario import run_scenario
from validate_research import validate
def shield(i):
    t=Target(200)
    for s in i["shields"]: t.timed_shields.append(TimedShield(s["name"],s["amount"],s["duration"],s["kind"]))
    r=t.receive(Damage(**{i["hit"]["kind"]:i["hit"]["amount"]}),now=i["hit"]["at"])
    return {"hp":r["remaining_hp"],"pools":{s.name:s.amount for s in t.timed_shields},"native":r}
def timing(i,id):
    actions=[{"at":0,"action":"shield","args":{"target":None,"name":"audit","amount":i["shield"],"duration":i["at"]}},
             {"at":0,"action":"attack","args":{"target":"dummy"}}]
    if id=="T03":
        actions.insert(1,{"at":0,"action":"periodic_damage","args":{"name":"audit","target":None,"packet":{"physical":i["incoming"]},"interval":i["at"],"ticks":1}})
        actions.append({"at":i["at"],"action":"advance"})
    else: actions.append({"at":i["at"],"action":"incoming","args":{"packet":{"physical":i["incoming"]}}})
    r=run_scenario({"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"documented","yi":{"total_ad":100,"bonus_ad":0},"targets":{"dummy":{"max_hp":10000}},"distances":{"dummy":100},"self_target":{"max_hp":200},"policy":{"attack_speed":1},"windup":i["windup"],"actions":actions})["result"]
    trace=[e for e in r["trace"] if e["time_ms"]==i["at"] and e["kind"] in ("incoming","damage")]
    return {"order":[e["kind"] for e in trace],"hp":r["summary"]["yi_hp"],"absorbed":next(e["absorbed"] for e in trace if e["kind"]=="incoming"),"trace":r["trace"]}
def evidence(m):
    o,r,c=[json.loads((ROOT/"strategy/v1c/research"/n).read_text()) for n in ("ontology.json","interaction_rules.json","claims.json")]
    o,r,c=copy.deepcopy((o,r,c))
    x=copy.deepcopy(c["claims"][0]);x.update(id="audit-synthetic-admission",statement="Synthetic audit fixture, never a gameplay claim",origin="Synthetic Round 04 negative control")
    if m=="reviewed_actual": x=None
    elif m=="synthetic_direct_promotion": x["level"]="E3"
    elif m=="wrong_patch": x.update(level="E3",patchScope="7.4",reviewMethod="synthetic",reviewer="audit")
    elif m=="e4_missing_protocol": x.update(level="E4",patchScope="7.3g",reviewMethod="synthetic",reviewer="audit",sampleSize=1)
    elif m=="rank_weight": x["weight"]=99
    elif m=="unreviewed_activation": x.update(activation={"kind":"self_cc_immunity","scope":"self"})
    elif m=="synthetic_complete_metadata": x.update(level="E3",patchScope="7.3g",reviewMethod="synthetic",reviewer="audit",limitations="not evidence")
    elif m=="raw_core_claim": x={"id":"audit-core","entity_id":"champion:master-yi","domain":"champion","field":"mechanics","value":None,"verification_status":"unknown"}
    elif m!="inherited": raise ValueError("unknown mutation")
    if x is not None:c["claims"].append(x)
    try:
        z=validate(o,r,c)
        return {"outcome":"ACCEPT","claims":len(z["claims"]),"synthetic":x is not None,"truth_certified":False}
    except (ValueError,KeyError,TypeError) as exc:
        return {"outcome":"REJECT","reason":str(exc),"truth_certified":False}
def main():
    p=json.loads(PACK.read_text())
    assert p["baseline_commit"]=="1e70b8b3987ff75a93f56480d4f406a31b94c6e5" and len(p["vectors"])==len({v["id"] for v in p["vectors"]})==14
    labs=json.loads(subprocess.check_output(["node",str(HERE/"round04_lab.cjs"),str(PACK)],text=True))
    rows=[]
    for v in p["vectors"]:
        id,i,e=v["id"],v["input"],v["expected"];a=labs.get(id);b=None
        try:
            if a and "error" in a: raise ValueError(a["error"])
            if id.startswith("S"):
                b=shield(i); actual=lambda z:{k:z[k] for k in ("hp","pools")}
                ok=actual(a)==(e["lab"] if id=="S05" else e) and actual(b)==(e["yi"] if id=="S05" else e)
            elif id.startswith("T"):
                b=timing(i,id);ok=a["order"]==e["lab_order"] and b["order"]==e["yi_order"] and a["hp"]==e["lab_hp"] and b["hp"]==e["yi_hp"] and b["absorbed"]==e["yi_absorbed"]
            else:
                b=evidence(i["mutation"]);ok=b["outcome"]==e["outcome"]
            status=({"expected_difference":"EXPECTED_DIFFERENCE","diagnostic":"DIAGNOSTIC"}.get(v["kind"],"PASS") if ok else "FAIL")
        except Exception as exc:status="FAIL";b={"error":repr(exc)}
        rows.append({"id":id,"status":status,"expected":e,"lab":a,"yi_or_strategy":b})
    report={"schema":1,"tested_commit":os.environ.get("GITHUB_SHA"),"pack_sha256":hashlib.sha256(PACK.read_bytes()).hexdigest(),"client_verified":False,"counts":dict(Counter(x["status"] for x in rows)),"results":rows}
    Path("/tmp/round04-vectors.json").write_text(json.dumps(report,indent=2,allow_nan=False)+"\n")
    print("R04_COUNTS "+json.dumps(report["counts"]))
    for x in rows:print("R04_VECTOR "+json.dumps(x,separators=(",",":")))
    return 1 if report["counts"].get("FAIL") else 0
if __name__=="__main__":sys.exit(main())
