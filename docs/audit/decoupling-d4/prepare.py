"""D4 metadata-only preparation. No rights authorization, source payload, or cutover.
Existing registry dispositions are not legal determinations. No network access.
"""
from pathlib import Path
from collections import Counter,defaultdict
import hashlib,json,subprocess,copy
ROOT=Path(__file__).resolve().parents[3]
BASE="6f613fe2d074fe2b5a9391d58fd5acefa55d5038"
D3="5d3fa672422acf5e01c94aae47a72c652effe732"
D4="acc519757d5ab1d551b48d0202c72ae2a4dadb6f"
OUT=Path("/tmp/d4-metadata")
A="docs/audit/"
PREFIX=A+"decoupling-d4/"
def git(*a):return subprocess.check_output(["git",*a],cwd=ROOT)
def need(v,m):
    if not v:raise AssertionError(m)
def read(p):return json.loads((ROOT/p).read_text())
def tree(ref):return dict((x.split(b"\t",1)[1].decode(),x.split(b"\t",1)[0]) for x in git("ls-tree","-r",ref).splitlines())
def counts(rows,k):return dict(sorted(Counter(x[k] for x in rows).items()))
def save(n,obj):(OUT/n).write_text(json.dumps(obj,indent=2,ensure_ascii=False)+"\n")
def unique(rows,k):
    index={x[k]:x for x in rows}
    need(len(index)==len(rows),"duplicate "+k)
    return index
def matrix(ledger,fields,reg,reviews,policy):
    need(policy["status"]=="reference_only" and policy["field_approvals"]==[],"policy drift: review required")
    sources=unique(reg["sources"],"id");review=unique(reviews["reviews"],"id")
    need(set(sources)==set(review),"source/review identity mismatch")
    vocab={(d,f):meta for d,fs in fields["domains"].items() for f,meta in fs.items()}
    rows=[];groups=defaultdict(list);byfield=defaultdict(list)
    unique(ledger["records"],"id")
    for c in ledger["records"]:
        s=sources[c["source_id"]];r=review[s["id"]]
        need(s["rights_review"]==r["status"] and s["rights_review"] in ("conditional","unresolved","restricted"),"rights status conflict")
        need((c["domain"],c["field"]) in vocab,"unknown vocabulary")
        need(all(c.get(k) not in (None,"") for k in ("source_locator","upstream_identity","unit","patch","region","mode")),"missing claim metadata")
        # Reference locators and IDs only. No claim values, source quotations,
        # full original content, authorization inference, or new acquisition.
        row={"claim_id":c["id"],"entity_id":c["entity_id"],"field_id":c["domain"]+":"+c["field"],
          "source_id":s["id"],"exact_locator":c["source_locator"],"upstream_identity":c["upstream_identity"],"unit":c["unit"],
          "scope":{"patch":c["patch"],"region":c["region"],"mode":c["mode"]},
          "evidence_kind":c["evidence_kind"],"verification_status":c["verification_status"],
          "retrieved_at":c["retrieved_at"],"registry_rights":s["rights_review"],"preliminary_review_date":reviews["reviewed_at"],
          "existing_access_review":s["access_review"],"approved_access_method":None,"rights_basis":None,
          "reviewer":None,"review_date":None,"permission_evidence":None,
          "raw_reuse":"NOT_AUTHORIZED","derived_reuse":"NOT_CLEARED_FOR_CUTOVER","embedded_reuse":"NOT_CLEARED_FOR_CUTOVER",
          "reference_only":"EXISTING_CONDITIONS_APPLY","canonical_promotion":False,"activation_allowed":False}
        rows.append(row);groups[(row["source_id"],row["field_id"])].append(row);byfield[row["field_id"]].append(row)
    fields_out=[]
    for d,f in sorted(vocab):
        fid=d+":"+f;rs=byfield[fid]
        fields_out.append({"field_id":fid,"claim_ids":[x["claim_id"] for x in rs],"claim_count":len(rs),
          "rights_counts":counts(rs,"registry_rights"),"disposition":"REVIEW_REQUIRED" if rs else "NO_EXISTING_CLAIM_NO_INFERENCE","field_approval":False})
    grouped=[{"source_id":s,"field_id":f,"claim_ids":[x["claim_id"] for x in rs],
      "claim_count":len(rs),"locators":sorted({x["exact_locator"] for x in rs}),"registry_rights":rs[0]["registry_rights"],
      "approval":False} for (s,f),rs in sorted(groups.items())]
    return rows,fields_out,grouped
def decision_check(d):
    need(d["status"]=="DRAFT_NOT_AUTHORIZED" and d["intended_use"]["status"]=="PROPOSED_FOR_OWNER_REVIEW","draft promoted")
    need(d["intended_use"]["runtime_network"] is False and d["intended_use"]["new_bulk_ingestion"] is False and d["intended_use"]["raw_duplication"] is False,"proposed use drift")
    need(d["O1"]["status"]=="BLOCKED" and d["O1"]["owner_intended_use_confirmation"] is None and not d["O1"]["permission_evidence"] and not d["O1"]["field_approvals"],"O1 invented")
    need(d["O2"]["status"]=="BLOCKED" and not d["O2"]["capture_records"] and not d["O2"]["independent_review_records"],"O2 invented")
    need(d["O5"]["status"]=="NOT_APPROVED" and d["O5"]["owner_signature"] is None and d["O5"]["decision_date"] is None,"O5 invented")
    need([x["id"] for x in d["O5"]["decisions"]]==["O5-A","O5-B","O5-C"] and all(x["decision"] is None and x["approved_scope"] is None and not x["evidence_refs"] for x in d["O5"]["decisions"]),"decision promotion")
    need(d["rollback"]["status"]=="NOT_RUN_GOVERNED_CUTOVER" and d["rollback"]["approval"] is None,"rollback promotion")
    need(d["invariants"]=={"canonical_transfer":"NOT_COMPLETED","raw_distribution":"BLOCKED","activation_allowed":False,"release":"BLOCKED","D5":"BLOCKED"},"invariant drift")
def reject(fn):
    try:fn()
    except (AssertionError,KeyError):return
    raise AssertionError("negative accepted")
def main():
    head=git("rev-parse","HEAD").decode().strip()
    old,cur,mainbase=map(tree,(D4,head,BASE))
    need(len(mainbase)==622 and all(cur.get(p)==v for p,v in old.items()),"D4 checkpoint altered")
    need({p for p in cur if p not in old}<=set([PREFIX+"owner_decisions.draft.json",PREFIX+"prepare.py",".github/workflows/decoupling-d4.yml"]),"unexpected files")
    diff=[p for p in mainbase if cur.get(p)!=mainbase[p]]
    d3=read(A+"DECOUPLING_D3_FINAL_ACCEPTANCE.json")
    need(set(diff)==set(d3["final_integration"]["summary"]["changed_paths"]) and len(diff)==5,"inherited D3 scope")
    readiness=read(A+"DECOUPLING_D4_READINESS.json")
    for p,v in readiness["source_blobs"].items():need(git("rev-parse","HEAD:"+p).decode().strip()==v,"readiness input drift "+p)
    pins=read("laboratory/quality/pins.json")["sha256"]
    need(len(pins)==6 and all(hashlib.sha256((ROOT/"laboratory"/p).read_bytes()).hexdigest()==h for p,h in pins.items()),"pins")
    ledger=read("core/knowledge/research.json");fields=read("core/knowledge/fields.json")
    reg=read("core/sources/registry.json");reviews=read("core/sources/rights_review.json");policy=read("core/sources/use_policy.json")
    d=read(PREFIX+"owner_decisions.draft.json");decision_check(d)
    rows,fs,groups=matrix(ledger,fields,reg,reviews,policy)
    need(len(rows)==458 and len(fs)==242 and len(groups)==261 and sum(x["claim_count"]>0 for x in fs)==214,"inventory denominator")
    need(counts(rows,"registry_rights")=={"conditional":364,"restricted":73,"unresolved":21},"claim rights counts")
    need(all(x["canonical_promotion"] is False and x["activation_allowed"] is False and "value" not in x for x in rows),"matrix promotion/raw data")
    # Negative controls exercise only detached in-memory records.
    x=copy.deepcopy(policy);x["field_approvals"]=[{"source_id":"riot_global"}]
    reject(lambda:matrix(ledger,fields,reg,reviews,x))
    x=copy.deepcopy(reg);x["sources"][0]["rights_review"]="cleared"
    reject(lambda:matrix(ledger,fields,x,reviews,policy))
    x=copy.deepcopy(ledger);x["records"][0]["source_id"]="unknown"
    reject(lambda:matrix(x,fields,reg,reviews,policy))
    x=copy.deepcopy(ledger);x["records"].append(x["records"][0])
    reject(lambda:matrix(x,fields,reg,reviews,policy))
    x=copy.deepcopy(d);x["O5"]["decisions"][0]["decision"]="APPROVED"
    reject(lambda:decision_check(x))
    x=copy.deepcopy(d);x["O2"]["capture_records"]=[{"synthetic":True}]
    reject(lambda:decision_check(x))
    x=copy.deepcopy(d);x["invariants"]["activation_allowed"]=True
    reject(lambda:decision_check(x))
    x=copy.deepcopy(d);x["O1"]["owner_intended_use_confirmation"]="APPROVED"
    reject(lambda:decision_check(x))
    OUT.mkdir(exist_ok=True)
    save("claim_rights_matrix.json",rows);save("field_rights_matrix.json",fs);save("source_field_groups.json",groups)
    summary={"tested_commit":head,"D4_checkpoint":D4,"protected_baseline_blobs":617,"inherited_D3_changes":5,"pins":6,
      "sources":len(reg["sources"]),"source_rights":counts(reg["sources"],"rights_review"),"claims":len(rows),"claim_rights":counts(rows,"registry_rights"),
      "fields":len(fs),"fields_with_claims":214,"fields_without_claims":28,"source_field_groups":len(groups),"distinct_locators":len({x["exact_locator"] for x in rows}),
      "field_approvals":0,"reviewer_approved":0,"negative_controls":8,"O1":"BLOCKED","O2":"BLOCKED","O5":"NOT_APPROVED",
      "cutover":"BLOCKED","canonical_transfer":"NOT_COMPLETED","governed_rollback":"NOT_RUN","activation_allowed":False,"release":"BLOCKED",
      "scope":"metadata-only governance preparation; existing preliminary dispositions, no fresh legal assessment, no source payloads"}
    save("summary.json",summary)
    need(not git("status","--porcelain","--untracked-files=no"),"checkout drift")
    print("D4_PREP "+json.dumps(summary,separators=(",",":")),flush=True)
if __name__=="__main__":main()
