"""Check client evidence submission metadata and local attachment bytes."""
import hashlib
import json
import re
from datetime import date
from pathlib import Path
from tools.field_types import nonnegative, identifier

ROOT = Path(__file__).resolve().parents[1]
REQUIRED = {"id","patch","region","mode","observed_on","entity_id","protocol","setup","trials","unit","attachments","submitter","status"}

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def validate_submission(row, root, as_of):
    require(isinstance(row, dict) and set(row) == REQUIRED, "submission fields")
    for key in REQUIRED - {"trials","attachments"}:
        require(isinstance(row[key], str) and row[key].strip(), "missing " + key)
    require(row["status"] == "submitted_unreviewed", "review cannot be self-issued")
    require(re.fullmatch(r"[0-9]+[.][0-9]+[a-z]?", row["patch"]), "exact patch required")
    require(row["region"] not in {"unknown","unspecified"} and row["mode"] not in {"unknown","unspecified"}, "exact scope required")
    require(identifier(row["entity_id"]), "invalid entity")
    require(date.fromisoformat(row["observed_on"]).isoformat() == row["observed_on"] and row["observed_on"] <= as_of, "invalid date")
    require(isinstance(row["trials"], list) and len(row["trials"]) > 0 and all(nonnegative(x) for x in row["trials"]), "invalid trial measurements")
    require(isinstance(row["attachments"], list) and len(row["attachments"]) > 0, "raw evidence required")
    seen = set()
    root = root.resolve()
    for entry in row["attachments"]:
        require(isinstance(entry, dict) and set(entry) == {"path","sha256","bytes"}, "attachment fields")
        require(isinstance(entry["path"], str) and not Path(entry["path"]).is_absolute(), "invalid attachment path")
        path = (root / entry["path"]).resolve()
        require(path.is_relative_to(root) and path.is_file(), "attachment outside root or missing")
        require(path not in seen, "duplicate attachment")
        seen.add(path)
        raw = path.read_bytes()
        require(type(entry["bytes"]) is int and entry["bytes"] > 0 and len(raw) == entry["bytes"], "attachment size mismatch")
        require(hashlib.sha256(raw).hexdigest() == entry["sha256"], "attachment hash mismatch")
    return "STRUCTURE_ONLY"

def validate_ledger(ledger, root):
    require(ledger["schema"] == 1 and date.fromisoformat(ledger["as_of"]).isoformat() == ledger["as_of"], "invalid ledger")
    rows = ledger["submissions"]
    require(len({r["id"] for r in rows}) == len(rows), "duplicate submission")
    for row in rows:
        validate_submission(row, root, ledger["as_of"])
    return {"submissions":len(rows),"client_verification":"NOT_PERFORMED","review":"REQUIRED"}

def main():
    ledger = json.loads((ROOT / "evidence/submissions.json").read_text(encoding="utf-8"))
    print(json.dumps(validate_ledger(ledger, ROOT / "evidence"), sort_keys=True))

if __name__ == "__main__":
    main()
