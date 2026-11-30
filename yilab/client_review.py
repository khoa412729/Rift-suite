"""Review ledger for client observations. Attestations are not automatic certification."""
import argparse
import hashlib
import json
from collections import defaultdict
from datetime import date
from pathlib import Path
from .client_evidence import ROOT, read_json, require, validate

def digest(row):
    return hashlib.sha256(json.dumps(row,sort_keys=True,separators=(",",":"),allow_nan=False).encode()).hexdigest()

def group_key(row):
    return (row["measurement"],row["setup"],row["client_build"],
            json.dumps(row["conditions"],sort_keys=True,separators=(",",":"),allow_nan=False))

def review_report(bundle,protocol,reviews,attachments):
    intake=validate(bundle,protocol,attachments)
    require(isinstance(reviews,dict) and reviews.get("schema")==1,"review schema")
    for key in ("game","patch","mode"):
        require(reviews.get(key)==protocol[key],"review "+key+" mismatch")
    rows={r["id"]:r for r in bundle["observations"]}
    entries=reviews.get("reviews")
    require(isinstance(entries,list),"reviews")
    decisions={}
    for entry in entries:
        require(isinstance(entry,dict),"review entry")
        oid=entry.get("observation_id")
        require(isinstance(oid,str) and oid in rows and oid not in decisions,"unknown/duplicate reviewed observation")
        row=rows[oid]
        require(entry.get("observation_digest")==digest(row),"review does not match observation")
        collector=row.get("collector")
        reviewer=entry.get("reviewer")
        require(isinstance(collector,str) and bool(collector.strip()),"collector required for review")
        require(isinstance(reviewer,str) and bool(reviewer.strip()) and reviewer.strip().casefold()!=collector.strip().casefold(),"independent reviewer required")
        require(entry.get("decision") in ("accepted","rejected","inconclusive"),"review decision")
        for key in ("notes","reviewed_at"):
            require(isinstance(entry.get(key),str) and bool(entry[key].strip()),"missing "+key)
        try:
            reviewed=date.fromisoformat(entry["reviewed_at"])
            recorded=date.fromisoformat(row["recorded_at"][:10])
        except ValueError as exc:
            raise ValueError("invalid review or recording date") from exc
        require(reviewed>=recorded,"review predates recording")
        if entry["decision"]=="accepted":
            require(entry.get("recording_examined") is True and entry.get("conditions_confirmed") is True and entry.get("measurement_reproduced") is True,"accepted review needs all attestations")
        decisions[oid]=entry["decision"]
    groups=defaultdict(list)
    for oid,row in rows.items():
        groups[group_key(row)].append(oid)
    reviewed_groups=[]
    for key,ids in sorted(groups.items()):
        if len(ids)>=protocol["minimum_repetitions"] and all(decisions.get(i)=="accepted" for i in ids):
            reviewed_groups.append({"measurement":key[0],"setup":key[1],"client_build":key[2],
                                    "conditions":json.loads(key[3]),"observations":sorted(ids)})
    return {"status":"review_records_only","intake":intake,"reviewed":len(decisions),
            "accepted":sum(x=="accepted" for x in decisions.values()),
            "rejected":sum(x=="rejected" for x in decisions.values()),
            "inconclusive":sum(x=="inconclusive" for x in decisions.values()),
            "unreviewed":len(rows)-len(decisions),"reviewed_groups":reviewed_groups,
            "client_verified":0,"release_certified":False}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("bundle",type=Path)
    p.add_argument("reviews",type=Path)
    p.add_argument("--attachments",type=Path,required=True)
    a=p.parse_args()
    try:
        report=review_report(read_json(a.bundle),read_json(ROOT/"quality/client_protocol.json"),read_json(a.reviews),a.attachments)
        print(json.dumps(report,indent=2))
        return 0
    except (ValueError,TypeError,KeyError,OSError,OverflowError) as exc:
        print(json.dumps({"status":"invalid","error":str(exc)}))
        return 1

if __name__=="__main__":
    raise SystemExit(main())
