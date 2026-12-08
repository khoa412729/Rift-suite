"""Executable remediation cases. All artifacts in memory; no real observations."""
import copy,io,json,os,sys,tempfile,zipfile,stat
from pathlib import Path
from collections import Counter
import policy as p
rows=[]
def case(id,group,fn):
    try:d=fn();status="PASS"
    except Exception as e:d={"error":type(e).__name__+": "+str(e)};status="FAIL"
    r={"id":id,"group":group,"status":status,"details":d};rows.append(r);print("R09_CASE "+json.dumps(r,separators=(",",":")),flush=True)
def reject(fn):
    try:fn()
    except (ValueError,KeyError,TypeError,zipfile.BadZipFile) as e:return {"rejected":str(e)}
    raise AssertionError("unexpected acceptance")
def eq(a,b):
    assert a==b,(a,b);return {"actual":a}
def packaging():
    for product,n in [("laboratory",1),("strategy",2)]:
        raw=p.fixture_zip(product);case("Z%02d"%n,"package",lambda raw=raw,product=product:p.verify_zip(raw,product))
        case("Z%02d"%(n+2),"package",lambda raw=raw,product=product:eq(raw==p.fixture_zip(product),True))
    raw=p.fixture_zip("laboratory")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:entries=[(x,z.read(x)) for x in z.namelist()]
    f=entries[0][0];m=p.manifest("laboratory")
    for id,add in [("Z05","core/Rift_Data_Pack_7_3g_v10_4_5_R2.json"),("Z06","qa/regression/fixture.json"),("Z07","../outside"),("Z08",f),("Z09","qa/v11/legacy_compat.html")]:
        bad=p.zip_bytes(entries+[(add,b"synthetic")]);case(id,"package",lambda bad=bad:reject(lambda:p.verify_zip(bad,"laboratory")))
    for id,key,val in [("Z10","distribution_allowed",True),("Z11","release","PASS"),("Z12","source_rights","CLEARED"),("Z13","baseline","R3"),("Z14","runtime_activation_allowed",True)]:
        altered={**m,key:val};bad=p.zip_bytes([(f,entries[0][1]),("manifest.json",p.enc(altered))]);case(id,"package",lambda bad=bad:reject(lambda:p.verify_zip(bad,"laboratory")))
    bad=p.zip_bytes([(f,entries[0][1][:-1]+b"x"),entries[1]])
    case("Z15","package",lambda:reject(lambda:p.verify_zip(bad,"laboratory")))
    case("Z16","package",lambda:reject(lambda:p.verify_zip(raw,"strategy")))
    case("Z17","package",lambda:reject(lambda:p.verify_zip(p.zip_bytes([entries[0]]),"laboratory")))
    case("Z18","package",lambda:reject(lambda:p.verify_zip(raw,"yi-lab")))
    case("Z19","package",lambda:reject(lambda:p.verify_zip(b"not zip","laboratory")))
    stream=io.BytesIO()
    with zipfile.ZipFile(stream,"w") as z:
        i=zipfile.ZipInfo(f);i.create_system=3;i.external_attr=0o120777<<16;z.writestr(i,entries[0][1]);z.writestr("manifest.json",entries[1][1])
    case("Z20","package",lambda:reject(lambda:p.verify_zip(stream.getvalue(),"laboratory")))
def calibration():
    with tempfile.TemporaryDirectory() as t:
        root=Path(t);scope={k:p.PROTOCOL[k] for k in ("schema","game","patch","mode")};scope["region"]="fixture-region"
        b={**scope,"observations":[]};r={**scope,"reviews":[]};plan={**scope,"comparisons":[]}
        actors={k:{"role":k,"principal":"fixture-"+k} for k in ("collector","reviewer","approver")}
        s=p.strict(p.pinned("yi-lab/examples/core_combo.json"));a=p.run_scenario(s)
        for i in range(1,4):
            data=("SYNTHETIC R09 "+str(i)).encode();name="fixture"+str(i)+".txt";(root/name).write_bytes(data)
            o={"id":str(i),"measurement":"B03.w_heal","unit":"hp","origin":"client_recording","setup":"synthetic R09","client_build":"fixture-only","recorded_at":"2026-12-08","collector":actors["collector"]["principal"],"conditions":{"rank":1},"value":30,"repetition":i,"attachment":name,"sha256":p.sha(data),"region":scope["region"]}
            b["observations"].append(o);r["reviews"].append({"observation_id":o["id"],"observation_digest":p.native_digest(o),"reviewer":actors["reviewer"]["principal"],"decision":"accepted","notes":"synthetic only","reviewed_at":"2026-12-08","recording_examined":True,"conditions_confirmed":True,"measurement_reproduced":True})
        plan["comparisons"]=[{"id":"fixture","observations":["1","2","3"],"measurement":"B03.w_heal","conditions":{"rank":1},"client_build":"fixture-only","setup":"synthetic R09","engine_commit":p.BASE,"metric":"healing","absolute_tolerance":1,"tolerance_reason":"fixture only","scenario":s,"input_sha256":a["input_sha256"],"result_sha256":a["result_sha256"]}]
        reg={"kind":"TEST_ONLY_PREDECLARED","region":scope["region"],"approved_on":"2026-12-07","approver":actors["approver"]["principal"],"plan":p.preplan(plan,scope["region"])}
        ident=p.engine_identity()
        def envelope(b,r,plan,reg,actors):
            return {"kind":"SYNTHETIC_TEST_ONLY","engine":ident,"protocol_sha256":p.digest(p.PROTOCOL),"bundle_sha256":p.digest(b),"reviews_sha256":p.digest(r),"plan_sha256":p.digest(plan),"registration_sha256":p.digest(reg),"actors_sha256":p.digest(actors),"activation_allowed":False}
        env=envelope(b,r,plan,reg,actors);anchor=p.digest(env)
        def verify(args=(b,r,plan,reg,actors),e=env,anchor=anchor):return p.verify_calibration(*args,e,anchor,root)
        case("C01","calibration",lambda:eq(verify()["comparisons"],["within_tolerance"]))
        for i,index,mutate in [
            (2,0,lambda x:x["observations"][0].update(value=99)),
            (3,1,lambda x:x["reviews"][0].update(notes="tampered")),
            (4,2,lambda x:x["comparisons"][0].update(absolute_tolerance=999)),
            (5,3,lambda x:x.update(approved_on="2026-12-08")),
            (6,4,lambda x:x["reviewer"].update(principal=x["collector"]["principal"]))]:
            args=copy.deepcopy([b,r,plan,reg,actors]);mutate(args[index]);case("C%02d"%i,"calibration",lambda args=args:reject(lambda:verify(args)))
        # Rehashed envelope cannot replace the independent trust anchor.
        args=copy.deepcopy([b,r,plan,reg,actors]);args[2]["comparisons"][0]["absolute_tolerance"]=999
        e=envelope(*args);case("C07","calibration",lambda:reject(lambda:verify(args,e,anchor)))
        # New trusted *fixture* envelope exercises semantic rejection independently of digest.
        def semantic(i,mutate):
            args=copy.deepcopy([b,r,plan,reg,actors]);mutate(args);e=envelope(*args)
            case("C%02d"%i,"calibration",lambda:reject(lambda:verify(args,e,p.digest(e))))
        semantic(8,lambda x:x[2]["comparisons"][0].update(absolute_tolerance=99))
        semantic(9,lambda x:x[3].update(approved_on="2026-12-08"))
        semantic(10,lambda x:x[4]["reviewer"].update(principal=x[4]["collector"]["principal"]))
        semantic(11,lambda x:x[1].update(region="other"))
        semantic(12,lambda x:x[0]["observations"][0].update(collector="impostor"))
        semantic(13,lambda x:x[1]["reviews"][0].update(reviewer="impostor"))
        semantic(14,lambda x:x[3].update(approver="impostor"))
        def wrongcommit(x):
            x[2]["comparisons"][0]["engine_commit"]="a"*40;x[3]["plan"]=p.preplan(x[2],scope["region"])
        semantic(15,wrongcommit)
        def wrongsetup(x):
            x[2]["comparisons"][0]["setup"]="synthetic other";x[3]["plan"]=p.preplan(x[2],scope["region"])
        semantic(16,wrongsetup)
        semantic(17,lambda x:x[1]["reviews"].pop())
        semantic(18,lambda x:x[2]["comparisons"][0].update(result_sha256="0"*64))
        e={**env,"activation_allowed":True};case("C19","calibration",lambda:reject(lambda:verify(e=e,anchor=p.digest(e))))
        (root/"fixture1.txt").write_bytes(b"SYNTHETIC R09 changed")
        case("C20","calibration",lambda:reject(verify))
        (root/"fixture1.txt").write_bytes(b"SYNTHETIC R09 1")
        args=copy.deepcopy([b,r,plan,reg,actors]);args[0]["observations"][0]["value"]=32;args[1]["reviews"][0]["observation_digest"]=p.native_digest(args[0]["observations"][0]);e=envelope(*args)
        case("C21","calibration",lambda:eq(verify(args,e,p.digest(e))["comparisons"],["mismatch"]))
        e={**env,"engine":{**ident,"yi_tree":"0"*40}}
        case("C22","calibration",lambda:reject(lambda:verify(e=e,anchor=p.digest(e))))
        case("C23","calibration",lambda:eq(p.strict(p.pinned("yi-lab/quality/client_observations.json"))["observations"],[]))
def main():
    case("I01","integration",p.protected);case("I02","integration",p.path_matrix)
    packaging();calibration()
    report={"schema":1,"tested_commit":os.getenv("GITHUB_SHA"),"counts":dict(Counter(x["status"] for x in rows)),"groups":dict(Counter(x["group"] for x in rows)),"cases":rows,"client_verified":0,"release_certified":False,"distribution_allowed":False}
    Path("/tmp/r09-remediation.json").write_text(json.dumps(report,indent=2)+"\n")
    print("R09_SUMMARY "+json.dumps({k:v for k,v in report.items() if k!="cases"},separators=(",",":")))
    return int(any(x["status"]!="PASS" for x in rows))
if __name__=="__main__":sys.exit(main())
