"""Audit-only runner. No changes to native engines, pins or release decisions."""
import hashlib,json,math,os,subprocess,sys
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parents[3]
HERE=Path(__file__).resolve().parent
PACK=HERE.parent/"cross_module_vectors_v1.draft.json"
sys.path[:0]=[str(ROOT/"yi-lab"),str(ROOT/"core")]
from yilab.combat import Combat,Damage,Modifiers,Target,TimedShield,effective_resistance,resistance_multiplier
from yilab.mechanics import YiState
from yilab.stats import inherited_stat
from yilab.scenario import _build
from tools.reference_reader import query

def reject(f):
    try: f()
    except ValueError: return "ValueError"
    return "ACCEPTED"

def scenario(profile="documented",speed=1):
    return _build({"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":profile,
        "yi":{"total_ad":100,"bonus_ad":0},"targets":{"dummy":{"max_hp":10000}},
        "distances":{"dummy":100},"actions":[],"policy":{"attack_speed":speed}})

def yi(v,lab):
    i=v["input"]; id=v["id"]
    if id in {"R01","R02","R03","R04","R05","R06"}:
        mod=Modifiers(armor_pen_pct=i["penetration_fraction"],armor_pen_flat=i["penetration_flat"])
        r=effective_resistance(i["resistance"],mod.armor_pen_pct,mod.armor_pen_flat)
        m=resistance_multiplier(r)
        hit=Target(10000,armor=i["resistance"]).receive(Damage(physical=i["raw_physical"]),mod)
        return {"effective_resistance":r,"multiplier":m,"post_resistance":hit["mitigated"]}
    if id=="R07": return {"yi_signed":Target(10000,armor=i["resistance"]).receive(Damage(physical=i["raw_physical"]))["mitigated"]}
    if id.startswith("D"):
        z=Target(i["max_hp"],armor=i["armor"],mr=i["mr"]).receive(Damage(**i["raw"]))
        return {**z["actual_by_type"],"total":z["mitigated"]}
    if id.startswith("G"): return {k:inherited_stat("stat_"+k,{"level":i["level"],"unmodified":True}) for k in ("hp","ad","armor","mr")}
    if id in {"A01","A02","A03","A04"}:
        # Deliberately inject actual Lab uncapped speed, not an independent formula.
        c=scenario(speed=lab["uncapped"])._c
        return {"attacks_per_second":c.effective_attack_speed(),"injected_uncapped":lab["uncapped"]}
    if id=="A05": return {"yi_"+p:scenario(p,i["attack_speed"])._c.effective_attack_speed() for p in ("legacy","documented","extended")}
    if id=="C01": return {"yi_"+p:scenario(p)._c.policy.crit_multiplier for p in ("legacy","documented","extended")}
    if id in {"S01","S02"}:
        t=Target(i["hp"],armor=i.get("armor",0),mr=i.get("mr",0))
        if id=="S01":
            t.timed_shields.extend([TimedShield("physical",i["physical_shield"],i["expiry_ms"],"physical"),TimedShield("universal",i["universal_shield"],i["expiry_ms"])])
            packet=Damage(physical=i["raw_physical"])
        else:
            t.timed_shields.append(TimedShield("magic",i["magic_shield"],i["expiry_ms"],"magic"))
            packet=Damage(magic=i["raw_magic"])
        z=t.receive(packet,now=i["hit_at_ms"])
        return {"absorbed":z["absorbed"],"hp_loss":z["actual"],"hp_remaining":z["remaining_hp"],"shield_remaining":z["remaining_shield"]}
    if id=="T01":
        y=YiState(total_ad=100,bonus_ad=0); y.advance(i["time_ms"]); e=y.emit("audit-probe")
        return {"yi_native_ms":e.time_ms}
    if id=="V01": return {"native":reject(lambda:Modifiers(armor_pen_pct=i["penetration_fraction"]))}
    if id=="V02": return {"native":reject(lambda:Damage(**i["raw"]))}
    if id=="V03": return {"native":reject(lambda:inherited_stat("stat_ad",{"level":i["level"],"unmodified":True}))}
    return {"unsupported":"no equivalent Yi adapter for this vector"}

def match(actual,expected):
    if isinstance(expected,dict):
        return isinstance(actual,dict) and all(k in actual and match(actual[k],v) for k,v in expected.items())
    if isinstance(expected,(int,float)) and not isinstance(expected,bool):
        return isinstance(actual,(int,float)) and not isinstance(actual,bool) and math.isfinite(actual) and math.isclose(actual,expected,rel_tol=1e-9,abs_tol=1e-9)
    return type(actual)==type(expected) and actual==expected

def classify(v,l,y):
    id=v["id"]; e=v["expected"]
    if "error" in l or "error" in y: return "FAIL","adapter raised unexpected error"
    if id=="T02": return "UNSUPPORTED","no proven equivalent same-time scheduler setup; no fabricated trace"
    if id=="K01":
        i=v["input"]; z=query({"records":[]},i["entity"],i["field"],i["patch"],i["region"],i["mode"])
        y["core_reference_result"]=z
        return ("DIAGNOSTIC" if match(z,e) and z["status"]=="no_exact_scope" else "FAIL"),"Core reader executed on empty synthetic ledger; Strategy admission not exercised"
    if id=="K02":
        if "unsupported" in l: return "UNSUPPORTED",l["unsupported"]
        ok=match(l,{k:e[k] for k in ("lab_pinned","lab_build_provisional","strategy")}) and l["provisional"] is not None
        return ("DIAGNOSTIC" if ok else "FAIL"),"actual tracked Lab artifact and Strategy table inspected; no canonical/client claim"
    if id in {"R07","A05","C01"}:
        return ("EXPECTED_DIFFERENCE" if match({**l,**y},e) else "FAIL"),"profile-specific result; not common-policy parity"
    if id=="V03":
        return ("EXPECTED_DIFFERENCE" if l["clamped"]==l["level15"] and l["as"] is None and y["native"]=="ValueError" else "FAIL"),"native clamp/null/exception distinction"
    if id in {"V01","V02"}:
        return ("PASS" if l["native"] is None and y["native"]=="ValueError" else "FAIL"),"native rejection via null/ValueError; normalized INVALID_INPUT"
    if id=="S02":
        return ("DIAGNOSTIC" if match(y,e["yi_expected"]) else "FAIL"),"Yi boundary expected; Lab observed, no expected Lab value asserted"
    if id=="T01":
        return ("DIAGNOSTIC" if match({**l,**y},e) else "FAIL"),"native event emission precision, not scheduler equivalence"
    if id.startswith("G"):
        return ("PASS" if match(l,e["lab_rounded"]) and match(y,e["raw"]) else "FAIL"),"pinned data; explicit rounding projection"
    if id in {"A01","A02","A03","A04"}:
        return ("PASS" if match(l,e) and match(y,{"attacks_per_second":e["attacks_per_second"]}) else "FAIL"),"adapter parity: Yi uses Lab uncapped input"
    return ("PASS" if match(l,e) and match(y,e) else "FAIL"),"both native functions match declared expectations"

def main():
    pack=json.loads(PACK.read_text())
    if pack["baseline_commit"]!="1e70b8b3987ff75a93f56480d4f406a31b94c6e5" or pack["patch"]!="7.3g" or pack["mode"]!="ranked" or len(pack["vectors"])!=29 or len({v["id"] for v in pack["vectors"]})!=29: raise ValueError("pack scope")
    # Byte-pin guard against unintentional data drift.
    pins=json.loads((ROOT/"laboratory/quality/pins.json").read_text())["sha256"]
    for p,digest in pins.items():
        if hashlib.sha256((ROOT/"laboratory"/p).read_bytes()).hexdigest()!=digest: raise ValueError("pin mismatch "+p)
    l=json.loads(subprocess.check_output(["node",str(HERE/"lab_adapter.cjs"),str(PACK)],text=True))
    results=[]
    for v in pack["vectors"]:
        a=l[v["id"]]
        try: b=yi(v,a)
        except Exception as exc: b={"error":type(exc).__name__+": "+str(exc)}
        try: status,note=classify(v,a,b)
        except Exception as exc: status,note="FAIL","classification error: "+str(exc)
        results.append({"id":v["id"],"status":status,"note":note,"lab":a,"yi_or_core":b})
    report={"schema":1,"tested_commit":os.getenv("GITHUB_SHA") or subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip(),
        "pack_sha256":hashlib.sha256(PACK.read_bytes()).hexdigest(),"client_verified":False,"scope":"selected native functions / isolated synthetic scenarios; no release gate",
        "counts":dict(Counter(x["status"] for x in results)),"results":results}
    out=Path(sys.argv[1]) if len(sys.argv)>1 else Path("/tmp/rift-compatibility-results.json")
    out.write_text(json.dumps(report,indent=2,allow_nan=False)+"\n")
    print("AUDIT_COUNTS "+json.dumps(report["counts"],sort_keys=True))
    for x in results: print("AUDIT_VECTOR "+json.dumps(x,separators=(",",":"),allow_nan=False))
    return 1 if report["counts"].get("FAIL",0) else 0
if __name__=="__main__": sys.exit(main())
