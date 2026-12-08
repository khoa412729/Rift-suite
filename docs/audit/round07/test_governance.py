"""Executable governance tests; actual native readers and synthetic negative controls."""
import copy,json,os,sys,tempfile,unittest,subprocess
from pathlib import Path
from collections import Counter
import policy as p
sys.path[:0]=[str(p.ROOT/"core"),str(p.ROOT/"strategy/v1c"),str(p.ROOT/"yi-lab")]
from tools.r2_local_reader import read_originals
from tools.reference_reader import open_reference,query
from tools.build_reference import build
from tools.check_snapshot_contract import check
from validate_research import load as load_strategy,validate
from yilab.scenario import run_scenario
RESULTS=[]
def case(id,group,fn):
    try:details=fn();status="PASS"
    except Exception as e:details={"error":type(e).__name__+": "+str(e)};status="FAIL"
    row={"id":id,"group":group,"status":status,"details":details};RESULTS.append(row);print("R07_CASE "+json.dumps(row,separators=(",",":"),ensure_ascii=True),flush=True)
def equal(actual,expected):
    assert actual==expected,(actual,expected)
    return {"actual":actual}
def reject(fn):
    try:fn()
    except (ValueError,KeyError,TypeError) as e:return {"rejected":str(e)}
    raise AssertionError("unexpected acceptance")
def main():
    d=p.descriptor();raw=p.encode(d);hash_=p.digest(raw)
    # Trust anchor for this test is the immutable selected Git baseline plus generated descriptor bytes.
    # This is not a deployed signature/owner approval service.
    case("I01","identity",lambda:p.validate_descriptor(raw,hash_))
    case("I02","identity",lambda:reject(lambda:p.validate_descriptor(raw,"0"*64)))
    case("I03","identity",lambda:reject(lambda:p.validate_descriptor(raw+b" ",hash_)))
    for i,(key,value) in enumerate([("version",2),("version",True),("patch","7.4"),("mode","aram"),("region","global"),("baseline","R3"),("checkout_commit","0"*40),("activation_allowed",True),("automatic_pin_upgrade",True),("network",True),("raw_payload",True),("release","PASS"),("rights","cleared"),("authority","core_canonical"),("unexpected","value")],4):
        altered=copy.deepcopy(d);altered[key]=value;b=p.encode(altered)
        case("I%02d"%i,"identity",lambda b=b:reject(lambda:p.validate_descriptor(b,p.digest(b))))
    for id,key,value in [("I19","path","../outside.json"),("I20","sha256","0"*64),("I21","blob","0"*40),("I22","bytes",0)]:
        a=copy.deepcopy(d);a["files"][0][key]=value;b=p.encode(a)
        case(id,"identity",lambda b=b:reject(lambda:p.validate_descriptor(b,p.digest(b))))
    duplicate=b'{"version":1,"version":1}';case("I23","identity",lambda:reject(lambda:p.validate_descriptor(duplicate,p.digest(duplicate))))
    bad=b'{"value":NaN}';case("I24","identity",lambda:reject(lambda:p.validate_descriptor(bad,p.digest(bad))))
    with tempfile.TemporaryDirectory() as t:
        case("I25","identity",lambda:reject(lambda:p.validate_descriptor(raw,hash_,t)))
        root=Path(t);f=d["files"][0];path=root/f["path"];path.parent.mkdir(parents=True);path.write_bytes(b"x"*f["bytes"])
        case("I26","identity",lambda:reject(lambda:p.validate_descriptor(raw,hash_,root)))
    for i,(c,a,t,want) in enumerate([
        ("core","read_r2_in_place","laboratory/core",True),("core","read_reference","core",True),
        ("laboratory","read_r2_in_place","laboratory/core",True),("laboratory","read_reference","core",True),("strategy","read_reference","core",True),("yi-lab","read_r2_in_place","laboratory/core",True),("yi-lab","read_reference","core",True),
        ("strategy","read_r2_in_place","laboratory/core",False),("strategy","rank_from_reference","core",False),("core","simulate","core",False),("laboratory","simulate_local","yi-lab",False),("yi-lab","expose_mutable_internal","yi-lab",False),("strategy","read_reference","laboratory",False),("unknown","read_reference","core",False),("laboratory","activate","laboratory",False),("core","publish_raw","core",False),("yi-lab","simulate_local","yi-lab",True),("strategy","decision_local","strategy",True)],1):
        case("D%02d"%i,"dependency",lambda c=c,a=a,t=t,want=want:equal(p.authorize(c,a,t),want))
    ledger=p.trusted("core/knowledge/research.json")["records"];registry={x["id"]:x for x in p.trusted("core/sources/registry.json")["sources"]};contract=p.trusted("core/knowledge/contract.json")
    record=next(r for r in ledger if r["id"]=="reksai-announcement-20261129")
    scope={k:record[k] for k in ("patch","region","mode","unit")}
    def admission(r=record,s=scope,l=ledger,fixture=False,c="strategy"):
        z=p.admit(c,r,s,l,registry,contract,test_fixture=fixture)
        assert z["canonical_value"] is None and not z["runtime_activation_allowed"] and z["rank_effect"]=="none" and not z["empirical_verified"]
        return z["classification"]
    case("E01","admission",lambda:equal(admission(),"REFERENCE_ONLY"))
    for i,k in enumerate(("patch","region","mode","unit"),2):
        s={**scope,k:"not-original-scope"}
        case("E%02d"%i,"admission",lambda s=s:equal(admission(s=s),"SCOPE_MISMATCH"))
    for i,k in enumerate(("source_locator","source_id","upstream_identity","limitations","retrieved_at"),6):
        r=copy.deepcopy(record);r.pop(k)
        case("E%02d"%i,"admission",lambda r=r:equal(admission(r=r),"REJECTED"))
    altered={**record,"value":"changed"};case("E11","admission",lambda:equal(admission(r=altered),"REJECTED"))
    unknown={**record,"id":"missing-claim"};case("E12","admission",lambda:equal(admission(r=unknown),"REJECTED"))
    case("E13","admission",lambda:equal(admission(l=ledger+[record]),"REJECTED"))
    synthetic={**record,"id":"audit-synthetic","evidence_kind":"synthetic","verification_status":"synthetic"}
    case("E14","admission",lambda:equal(admission(r=synthetic,l=[synthetic]),"TEST_ONLY"))
    promoted={**record,"verification_status":"reproduced","evidence_kind":"reproduced_observation"}
    case("E15","admission",lambda:equal(admission(r=promoted),"REJECTED"))
    case("E16","admission",lambda:equal(admission(fixture=True),"TEST_ONLY"))
    case("E17","admission",lambda:equal(admission(c="unknown"),"REJECTED"))
    for id,patch,want in [("E18",{"value":None,"verification_status":"unknown"},"UNKNOWN"),("E19",{"verification_status":"disputed"},"CONFLICT"),("E20",{"source_id":"invented"},"REJECTED"),("E21",{"upstream_identity":"unresolved"},"REJECTED")]:
        rr={**record,**patch};case(id,"admission",lambda rr=rr,want=want:equal(admission(r=rr,l=[rr]),want))
    peer={**record,"id":"audit-conflicting-peer","value":"2026-12-05"}
    case("E22","admission",lambda:equal(admission(l=[record,peer]),"CONFLICT"))
    stat=next(r for r in ledger if r["id"]=="stat-yi-master-nov29")
    stat_scope={k:p.scope_value(stat,k) for k in p.scope_keys(stat)}
    case("E23","admission",lambda:equal(admission(r=stat,s=stat_scope),"REFERENCE_ONLY"))
    case("E24","admission",lambda:equal(admission(r=stat,s={k:v for k,v in stat_scope.items() if k!="window"}),"REJECTED"))
    for i,(k,v) in enumerate([("window","season_to_date_reported"),("rank","diamond_plus"),("role","baron"),("snapshot_date","2026-11-28"),("champion_id","champion:garen"),("region","global")],25):
        case("E%02d"%i,"admission",lambda k=k,v=v:equal(admission(r=stat,s={**stat_scope,k:v}),"SCOPE_MISMATCH"))
    peer={**stat,"id":"audit-different-window","value":{**stat["value"],"window":"season_to_date_reported","win_rate":0.99}}
    case("E31","admission",lambda:equal(admission(r=stat,s=stat_scope,l=[stat,peer]),"REFERENCE_ONLY"))
    same={**stat,"id":"audit-same-window","value":{**stat["value"],"win_rate":0.99}}
    case("E32","admission",lambda:equal(admission(r=stat,s=stat_scope,l=[stat,same]),"CONFLICT"))
    forged={**record,"reviewer":"audit","reviewMethod":"complete synthetic metadata","rights":"cleared","activation_allowed":True}
    case("E33","admission",lambda:equal(admission(r=forged),"REJECTED"))
    # Actual native Core reader; exact scope vs missing ranked scope, not fabricated client data.
    def native_core():
        k,r=read_originals(p.ROOT/"laboratory",p.trusted("core/baseline/r2_manifest.json"))
        assert k["patch"]==r["targetPatch"]=="7.3g"
        return {"pins":2,"read_in_place":True}
    case("N01","native",native_core)
    def native_bundle():
        a=build();assert a==build()
        # Digest anchored by rebuilding exact pinned allowlisted payload, not supplied by candidate zip.
        data,cons=open_reference(a,p.digest(a))
        assert cons["status"]=="reference_reader_pilot_only" and len(data["records"])==len(ledger)
        z=query(data,record["entity_id"],record["field"],scope["patch"],scope["region"],scope["mode"])
        assert z["canonical_value"] is None and z["runtime_activation_allowed"] is False and z["records"]
        assert query(data,record["entity_id"],record["field"],"7.3g","global","ranked")["status"]=="no_exact_scope"
        return {"reference_bundle_sha256":p.digest(a),"records":len(data["records"]),"ranked_global_exact_records":sum(r["patch"]=="7.3g" and r["region"]=="global" and r["mode"]=="ranked" for r in data["records"]),"runtime_activation":False}
    case("N02","native",native_bundle)
    case("N03","native",lambda:reject(lambda:open_reference(build(),"0"*64)))
    case("N04","native",lambda:check(p.read("core/integration/snapshot_contract.json"),p.read("core/baseline/r2_manifest.json"),p.read("core/integration/consumer_contract.json")))
    def strategy():
        z=load_strategy()
        assert len(z["ontology"]["champions"])==143 and len(z["claims"])==279
        o,r,c=[p.read("strategy/v1c/research/"+n) for n in ("ontology.json","interaction_rules.json","claims.json")]
        claim=copy.deepcopy(c["claims"][0]);claim.update(id="audit-synthetic-complete",level="E3",patchScope="7.3g",reviewMethod="synthetic",reviewer="audit",limitations="not evidence")
        c["claims"].append(claim)
        assert len(validate(o,r,c)["claims"])==280
        # Structural acceptance cannot create membership in trusted Core ledger.
        return {"native_structural_accepts_synthetic":True,"runtime_promotion":False,"real_claims":279}
    case("N05","native",strategy)
    def yi():
        s=p.read("yi-lab/examples/core_combo.json");r=run_scenario(s);assert r["client_verified"] is False and r["status"]=="scenario_model"
        obs=p.read("yi-lab/quality/client_observations.json")["observations"];assert len(obs)==0
        return {"scenario_status":r["status"],"client_verified":False,"observations":len(obs)}
    case("N06","native",yi)
    e=p.trusted("docs/audit/round06_execution_evidence.json",p.EVIDENCE)
    def cut(e):
        z=p.assess_cutover(e);assert not any(z[k] for k in ("runtime_activation_allowed","canonical_transfer_allowed","release_allowed"));return z
    case("G01","cutover",lambda:equal(cut(e)["technical"],"PASS"))
    fake=copy.deepcopy(e);fake["current"][0]["status"]="FAIL"
    case("G02","cutover",lambda:equal(cut(fake)["decision"],"HOLD"))
    fake=copy.deepcopy(e);fake["source_rights"]="CLEARED"
    case("G03","cutover",lambda:equal(cut(fake)["decision"],"HOLD"))
    case("G04","cutover",lambda:equal(cut({})["decision"],"HOLD"))
    case("G05","cutover",lambda:equal(cut(e)["governance"],p.trusted("core/integration/snapshot_contract.json")["cutover_gates"]))
    case("G06","cutover",lambda:equal(cut(e)["decision"],"ISOLATED_TECHNICAL_ACCEPTANCE_ONLY"))
    out={"schema":1,"tested_commit":os.getenv("GITHUB_SHA"),"baseline":p.BASE,"evidence_commit":p.EVIDENCE,"counts":dict(Counter(x["status"] for x in RESULTS)),"groups":dict(Counter(x["group"] for x in RESULTS)),"descriptor":d,"descriptor_sha256":hash_,"cutover":cut(e),"cases":RESULTS}
    assert len({x["id"] for x in RESULTS})==len(RESULTS)
    Path("/tmp/round07-evidence.json").write_text(json.dumps(out,indent=2)+"\n")
    print("R07_SUMMARY "+json.dumps({k:v for k,v in out.items() if k!="cases"},separators=(",",":")),flush=True)
    return 1 if out["counts"].get("FAIL",0) else 0
if __name__=="__main__":sys.exit(main())
