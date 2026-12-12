"""Read-only quality inventory. Structural checks do not verify gameplay."""
from collections import Counter
from urllib.parse import urlsplit
import json
from tools.check_research_batch import load

def require(ok,msg):
    if not ok:
        raise ValueError(msg)

def compute(ledger,fields,source_hosts):
    rows=ledger["records"]
    for r in rows:
        u=urlsplit(r["source_locator"])
        require(u.scheme=="https" and u.hostname in source_hosts.get(r["source_id"],[]) and not u.username and not u.password and u.port is None,"source host mismatch: "+r["id"])
        if r["source_id"]=="riot_global" and "wild-rift-patch-notes-" in u.path:
            expected="wild-rift-patch-notes-"+r["patch"].replace(".","-")
            aliases={"5.2":{"wild-rift-patch-notes-52"},"7.2e":{"wild-rift-patch-notes-72e"},"7.0":{"wild-rift-patch-notes-70"}}
            require(u.path.rstrip("/").split("/")[-1] in ({expected}|aliases.get(r["patch"],set())),"publisher patch locator mismatch")
    latest=[r for r in rows if r["patch"]=="7.3g"]
    return {
        "records":len(rows),
        "by_source":dict(Counter(r["source_id"] for r in rows)),
        "by_mode":dict(Counter(r["mode"] for r in rows)),
        "by_region":dict(Counter(r["region"] for r in rows)),
        "unique_entities_by_domain":{d:len({r["entity_id"] for r in rows if r["domain"]==d}) for d in fields["domains"]},
        "target_patch":{"id":"7.3g","records":len(latest),"ranked_global_exact":sum(r["mode"]=="ranked" and r["region"]=="global" for r in latest),"standard_balance_global":sum(r["mode"]=="standard_balance" and r["region"]=="global" for r in latest)},
        "unknown_patch":sum(r["patch"]=="unknown" for r in rows),
        "ranked_snapshots_missing_sample":sum(r["domain"]=="ranked_stat" and r["value"]["sample_size"] is None for r in rows),
        "client_verified":sum(r["verification_status"] in {"observed","reproduced"} for r in rows),
        "canonical_values":0,
        "broad_locator_claim_ids":sorted(r["id"] for r in rows if r["source_locator"].endswith("/news/game-updates/"))
    }

def check(audit,ledger,fields):
    require(audit["schema"]==1 and audit["as_of"]==ledger["as_of"],"audit metadata mismatch")
    result=compute(ledger,fields,audit["source_hosts"])
    require(all(audit[k]==v for k,v in result.items()),"quality inventory drift")
    return {"quality_inventory":"PASS","release":"BLOCKED",**result}
def main():
    print(json.dumps(check(load("knowledge/quality_audit.json"),load("knowledge/research.json"),load("knowledge/fields.json")),sort_keys=True))
if __name__=="__main__":
    main()
