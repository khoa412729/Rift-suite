"""Synthetic and actual empty-ledger checks; no recordings are created or admitted as real."""
import copy,hashlib,json,os,subprocess,sys,tempfile
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parents[3];BASE="b9508bc26aca9b59e023c905ce95f4c3368d5f29"
sys.path.insert(0,str(ROOT/"yi-lab"))
from yilab.client_evidence import validate
from yilab.client_review import digest,review_report
from yilab.calibration import compare
from yilab.scenario import run_scenario
def read(p):return json.loads((ROOT/p).read_text())
def sha(x):return hashlib.sha256(json.dumps(x,sort_keys=True,separators=(",",":"),allow_nan=False).encode()).hexdigest()
P=read("yi-lab/quality/client_protocol.json");scope={k:P[k] for k in ("schema","game","patch","mode")};rows=[]
def case(id,fn):
    try: d=fn();row={"id":id,"status":"PASS","details":d}
    except Exception as e:row={"id":id,"status":"FAIL","details":str(e)}
    rows.append(row);print("R08_EVIDENCE "+json.dumps(row,separators=(",",":")),flush=True)
def expect(fn):
    try:fn()
    except (ValueError,KeyError,TypeError) as e:return {"rejected":str(e)}
    raise AssertionError("unexpected acceptance")
def equal(a,b):
    assert a==b,(a,b);return {"actual":a}
def actual_empty():
    b=read("yi-lab/quality/client_observations.json");r=read("yi-lab/quality/client_reviews.json");p=read("yi-lab/quality/calibration_plans.json")
    i=validate(b,P,ROOT/"yi-lab/quality");v=review_report(b,P,r,ROOT/"yi-lab/quality");c=compare(b,P,r,ROOT/"yi-lab/quality",p)
    assert i["observations"]==v["reviewed"]==len(c["comparisons"])==c["client_verified"]==0
    return {"observations":0,"reviews":0,"comparisons":0,"measurement_groups":len(P["measurements"]),"minimum_repetitions":P["minimum_repetitions"],"core_protocols":len(read("core/evidence/verification_queue.json")["cases"])}
def bound_compare(b,r,p,root,approved_digest):
    # Proposed test-only review binding: trusted plan digest, exact engine checkout,
    # full reviewed setup identity and native checks. No authentication/approval service.
    if sha(p)!=approved_digest:raise ValueError("approved plan digest mismatch")
    for x in p["comparisons"]:
        if x["engine_commit"]!=BASE:raise ValueError("engine commit not selected baseline")
        subset=[o for o in b["observations"] if o["id"] in x["observations"]]
        if not subset or any(o["setup"]!=x["setup"] for o in subset):raise ValueError("setup mismatch")
    diff=subprocess.run(["git","diff","--exit-code",BASE,"--","yi-lab","laboratory/core"],cwd=ROOT,capture_output=True)
    if diff.returncode:raise ValueError("engine/pins differ from selected baseline")
    native=copy.deepcopy(p)
    for x in native["comparisons"]:x.pop("setup")
    z=compare(b,P,r,root,native)
    assert z["client_verified"]==0 and not z["release_certified"]
    return z
def main():
    case("P01",actual_empty)
    with tempfile.TemporaryDirectory() as t:
        root=Path(t);b={**scope,"observations":[]};r={**scope,"reviews":[]};p={**scope,"comparisons":[]}
        # Native test schema declares client_recording; bytes are explicit synthetic text fixtures.
        # They never enter committed observation or review ledgers.
        for i in range(1,4):
            raw=("SYNTHETIC TEST ONLY "+str(i)).encode();name="fixture"+str(i)+".txt";(root/name).write_bytes(raw)
            o={"id":str(i),"measurement":"B03.w_heal","unit":"hp","origin":"client_recording","setup":"synthetic fixture","client_build":"test-only","recorded_at":"2026-12-08","collector":"fixture-a","conditions":{"rank":1},"value":30,"repetition":i,"attachment":name,"sha256":hashlib.sha256(raw).hexdigest()}
            b["observations"].append(o);r["reviews"].append({"observation_id":o["id"],"observation_digest":digest(o),"reviewer":"fixture-b","decision":"accepted","notes":"synthetic fixture only","reviewed_at":"2026-12-08","recording_examined":True,"conditions_confirmed":True,"measurement_reproduced":True})
        s=read("yi-lab/examples/core_combo.json");a=run_scenario(s)
        p["comparisons"]=[{"id":"fixture","observations":["1","2","3"],"measurement":"B03.w_heal","conditions":{"rank":1},"client_build":"test-only","setup":"synthetic fixture","engine_commit":BASE,"metric":"healing","absolute_tolerance":1,"tolerance_reason":"synthetic fixture only","scenario":s,"input_sha256":a["input_sha256"],"result_sha256":a["result_sha256"]}]
        case("P02",lambda:equal(validate(b,P,root)["observations"],3))
        case("P03",lambda:equal(len(review_report(b,P,r,root)["reviewed_groups"]),1))
        case("P04",lambda:equal(bound_compare(b,r,p,root,sha(p))["comparisons"][0]["status"],"within_tolerance"))
        for id,field,value in [("P05","origin","simulation"),("P06","unit","ms"),("P07","attachment","../outside.txt"),("P08","sha256","0"*64),("P09","repetition",2)]:
            x=copy.deepcopy(b);x["observations"][0][field]=value
            case(id,lambda x=x:expect(lambda:validate(x,P,root)))
        x=copy.deepcopy(b);x["observations"][1]["attachment"]=x["observations"][0]["attachment"];x["observations"][1]["sha256"]=x["observations"][0]["sha256"]
        case("P10",lambda:expect(lambda:validate(x,P,root)))
        for id,field,value in [("P11","reviewer","fixture-a"),("P12","observation_digest","0"*64),("P13","recording_examined",False),("P14","reviewed_at","2026-12-07")]:
            x=copy.deepcopy(r);x["reviews"][0][field]=value;case(id,lambda x=x:expect(lambda:review_report(b,P,x,root)))
        x=copy.deepcopy(r);x["reviews"].pop()
        case("P15",lambda:expect(lambda:bound_compare(b,x,p,root,sha(p))))
        for id,field,value in [("P16","result_sha256","0"*64),("P17","conditions",{"rank":2}),("P18","metric","damage"),("P19","tolerance_reason",""),("P20","engine_commit","a"*40),("P21","setup","other setup")]:
            x=copy.deepcopy(p);x["comparisons"][0][field]=value
            case(id,lambda x=x:expect(lambda:bound_compare(b,r,x,root,sha(x))))
        x=copy.deepcopy(p);x["comparisons"][0]["absolute_tolerance"]=100
        case("P22",lambda:expect(lambda:bound_compare(b,r,x,root,sha(p))))
        x=copy.deepcopy(b);x["observations"][0]["value"]=32;y=copy.deepcopy(r);y["reviews"][0]["observation_digest"]=digest(x["observations"][0])
        case("P23",lambda:equal(bound_compare(x,y,p,root,sha(p))["comparisons"][0]["status"],"mismatch"))
        # Expose native limitations without altering runtime: engine commit is syntax only;
        # native plan does not bind setup or prove independent review identity.
        x=copy.deepcopy(p);x["comparisons"][0]["engine_commit"]="a"*40;x["comparisons"][0].pop("setup")
        case("P24",lambda:equal(compare(b,P,r,root,x)["comparisons"][0]["engine_commit_declared"],"a"*40))
    result={"schema":1,"tested_commit":os.getenv("GITHUB_SHA"),"counts":dict(Counter(x["status"] for x in rows)),"cases":rows,"client_verified":0,"release_certified":False,"fixture_only":True}
    Path("/tmp/r08-evidence.json").write_text(json.dumps(result,indent=2)+"\n")
    print("R08_EVIDENCE_COUNTS "+json.dumps(result["counts"]))
    return int(any(x["status"]!="PASS" for x in rows))
if __name__=="__main__":sys.exit(main())
