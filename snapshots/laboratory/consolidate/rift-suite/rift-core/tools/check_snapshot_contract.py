"""Validate snapshot governance and recorded build parity evidence, not live QA."""
import json,re
from tools.check_research_batch import load
def require(ok,msg):
    if not ok:
        raise ValueError(msg)
def check(c,m,consumer):
    require(c["schema"]==1 and c["status"]=="migration_pilot","unexpected migration status")
    a=c["authority"]
    require(a["target"]=="khoa412729/Rift-Core" and a["current_r2_original_repository"]==m["repository"] and a["current_r2_original_commit"]==m["commit"],"authority source mismatch")
    require(a["transfer"]=="NOT_COMPLETED" and a["raw_redistribution"]=="BLOCKED","unapproved source transfer")
    require(c["baseline"]["id"]==m["baseline"] and c["baseline"]["patch"]==m["patch"] and c["baseline"]["files"]==[{k:f[k] for k in ("path","blob","sha256")} for f in m["files"]],"baseline pin mismatch")
    rules=c["rules"]
    require(rules["runtime_network"]=="forbidden" and rules["automatic_pin_upgrade"] is False and rules["research_to_runtime"] is False,"unsafe runtime policy")
    policies=c["consumer_policies"]
    require(len(policies)==3 and {p["repository"] for p in policies}=={p["repository"] for p in consumer["consumers"]},"consumer set mismatch")
    require(all(p["runtime_activation"] is False for p in policies),"unauthorized runtime activation")
    p=c["lab_pilot"]
    require(p["repository"]==m["repository"] and p["base_commit"]==m["commit"] and p["branch"]!="main" and p["main_changed"] is False,"pilot provenance")
    require(all(re.fullmatch(r"[0-9a-f]{40}",p[k]) for k in ("base_commit","tested_commit","full_gate_commit","original_engine_blob")),"invalid pilot pin")
    require(p["result"]=="PASS" and type(p["run_id"]) is int and p["run_id"]>0 and p["projection_assertions"]>0 and p["policy_assertions"]>0,"missing parity evidence")
    outputs=p["outputs"]
    require(len(outputs)==2 and {x["path"] for x in outputs}=={"Rift_Laboratory_v1_1_preview.html","qa/v11/legacy_compat.html"},"missing runtime outputs")
    require(all(re.fullmatch(r"[0-9a-f]{64}",x["sha256"]) and x["comparison"]=="byte_identical_sha256" for x in outputs),"unverified build parity")
    q=next(x["build_parity"] for x in consumer["consumers"] if x["repository"]==p["repository"])
    require(q=={"commit":p["tested_commit"],"run_id":p["run_id"],"result":p["result"],"outputs":outputs},"consumer evidence mismatch")
    gates=c["cutover_gates"]
    require(gates["byte_parity"]=="PASS" and gates["full_lab_quality"]==p["full_quality_gate"] and gates["source_rights"]=="BLOCKED" and gates["canonical_source_transfer"]=="NOT_COMPLETED" and gates["consumer_runtime_approval"]=="PENDING" and gates["rollback_test"]=="NOT_RUN" and gates["official_release"]=="BLOCKED","cutover gate relaxed")
    return {"snapshot_governance":"PASS","lab_build_parity":"PASS","lab_full_quality":p["full_quality_gate"],"source_transfer":"NOT_COMPLETED","release":"BLOCKED"}
def main():
    print(json.dumps(check(load("integration/snapshot_contract.json"),load("baseline/r2_manifest.json"),load("integration/consumer_contract.json")),sort_keys=True))
if __name__=="__main__":
    main()
