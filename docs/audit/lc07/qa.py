import json, hashlib, subprocess
from pathlib import Path
R=Path(__file__).resolve().parents[3]
B="531686181f5877e5e7b0ee89877054d662c14482"
P="1f0072dcad62a8fb1f8d6892aaa13c12cd2cca20"
def read(p): return json.loads((R/p).read_text())
def git(*a): return subprocess.check_output(["git",*a],cwd=R).decode().strip()
def sha(p): return hashlib.sha256((R/p).read_bytes()).hexdigest()
d=read("docs/audit/lc07/READINESS.json")
m=read("docs/audit/lc06/mapping.json")
g=read("strategy/v1c/docs/release_gates.json")
a=read("docs/audit/LC05C_INTEGRATION_ACCEPTANCE.json")
assert set(d["semanticReview"]["atoms"])=={x["id"] for x in m["atoms"]}
assert set(d["semanticReview"]["roles"])=={x["role"] for x in m["mappings"]}
assert d["ledger"]["gateStatuses"]=={x["id"]:x["status"] for x in g["gates"]}
assert git("rev-parse",P+":strategy")==git("rev-parse","HEAD:strategy")
assert git("rev-parse",B+":docs/audit/lc06")==git("rev-parse","HEAD:docs/audit/lc06")
assert sha(a["artifact"]["path"])==a["artifact"]["sha256"]==d["productArtifact"]["sha256"]
assert sha(a["manifest"]["path"])==a["manifest"]["sha256"]
assert all(p.startswith("docs/audit/lc07/") or p==".github/workflows/lc07-readiness.yml" for p in git("diff","--name-only",B,"HEAD").splitlines())
assert d["status"]=="READINESS_REVIEW_BLOCKED_RELEASE" and not any(d[k] for k in ("mainMerged","scoringChanged","releaseGatesChanged"))
print(json.dumps({"commit":git("rev-parse","HEAD"),"artifactSha256":a["artifact"]["sha256"],"gateStatuses":d["ledger"]["gateStatuses"],"atomsReviewed":len(m["atoms"]),"rolesReviewed":len(m["mappings"]),"status":d["status"],"productTreeUnchanged":True},sort_keys=True,indent=2))
