"""Independent review receipt validation; no automatic client claim promotion."""
import hashlib
import json
from datetime import date
from pathlib import Path
from tools.check_evidence import validate_ledger
from tools.check_research_batch import load

ROOT=Path(__file__).resolve().parents[1]
REQUIRED={"id","submission_id","submission_sha256","reviewer","reviewed_on","decision","rationale","checks"}
CHECKS={"protocol","scope","measurements","attachments","reuse_permission"}
def require(ok,msg):
    if not ok:
        raise ValueError(msg)
def row_digest(row):
    return hashlib.sha256(json.dumps(row,sort_keys=True,separators=(",",":"),ensure_ascii=False).encode("utf-8")).hexdigest()
def valid_date(s):
    try:
        return isinstance(s,str) and date.fromisoformat(s).isoformat()==s
    except ValueError:
        return False
def check(submissions,reviews,root):
    validate_ledger(submissions,root)
    require(reviews["schema"]==1 and valid_date(reviews["as_of"]) and reviews["as_of"]>=submissions["as_of"] and reviews["status"]=="review_intake_only","review metadata")
    by_id={r["id"]:r for r in submissions["submissions"]}
    seen=set()
    for r in reviews["reviews"]:
        require(isinstance(r,dict) and set(r)==REQUIRED,"review shape")
        require(all(isinstance(r[k],str) and r[k].strip() for k in REQUIRED-{"checks"}),"missing review metadata")
        require(r["id"] not in seen,"duplicate review")
        seen.add(r["id"])
        require(r["submission_id"] in by_id,"missing submission")
        s=by_id[r["submission_id"]]
        require(r["reviewer"].strip().casefold()!=s["submitter"].strip().casefold(),"self-review")
        require(r["submission_sha256"]==row_digest(s),"submission changed")
        require(valid_date(r["reviewed_on"]) and s["observed_on"]<=r["reviewed_on"]<=reviews["as_of"],"review date")
        require(r["decision"] in {"accepted_for_further_review","rejected","needs_more_evidence"},"unsupported promotion")
        require(isinstance(r["checks"],dict) and set(r["checks"])==CHECKS and all(v in {"pass","fail","unknown"} for v in r["checks"].values()),"invalid checks")
        if r["decision"]=="accepted_for_further_review":
            require(all(v=="pass" for v in r["checks"].values()),"unresolved review checks")
    return {"review_metadata":"PASS","submissions":len(by_id),"reviews":len(seen),"client_verification":"NOT_PERFORMED","canonical_release":"BLOCKED"}
def main():
    print(json.dumps(check(load("evidence/submissions.json"),load("evidence/reviews.json"),ROOT/"evidence"),sort_keys=True))
if __name__=="__main__":
    main()
