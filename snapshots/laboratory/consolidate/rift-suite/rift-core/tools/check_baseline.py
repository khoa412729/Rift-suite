"""Check reference-only baseline metadata; never download or authorize content."""
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def load(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))

def require(condition, message):
    if not condition:
        raise ValueError(message)

def verify_bytes(raw, entry):
    require(len(raw) == entry["bytes"], "byte length mismatch")
    require(hashlib.sha256(raw).hexdigest() == entry["sha256"], "SHA-256 mismatch")

def validate(manifest, audit, registry, review, backlog, root=ROOT):
    require(manifest["materialization"] == "reference_only", "unexpected materialization")
    require(manifest["rights"] == "unresolved_mixed_sources_no_bulk_copy", "unresolved rights must stay explicit")
    require(re.fullmatch(r"[0-9a-f]{40}", manifest["commit"]), "invalid pinned commit")
    require(manifest["commit"] == audit["source_commit"], "source revision mismatch")
    entries = manifest["files"]
    require(len(entries) == 2 and len({f["path"] for f in entries}) == 2, "two unique baseline files required")
    for f in entries:
        require(re.fullmatch(r"[0-9a-f]{64}", f["sha256"]), "invalid SHA-256")
        require(re.fullmatch(r"[0-9a-f]{40}", f["blob"]), "invalid blob ID")
        require(isinstance(f["bytes"], int) and f["bytes"] > 0, "invalid byte count")
        require(not (root / f["path"]).exists(), "reference-only raw file found in repo")
    k = audit["knowledge"]
    require(k["champions"] == k["unique_champions"], "duplicate champion")
    require(k["ability_slots"] == k["champions"] * k["expected_slots_per_champion"], "slot count mismatch")
    require(k["attack_speed_base_present"] + len(k["attack_speed_missing"]) == k["champions"], "attack speed count mismatch")
    require(0 <= k["formula_slots"] <= k["ability_slots"], "invalid formula coverage")
    require(0 <= k["formula_champions"] <= k["champions"], "invalid champion coverage")
    for name, field in k["fields"].items():
        require(min(field.values()) >= 0 and field["present"] + field["unknown"] == k["ability_slots"], f"{name} count mismatch")
    ids = [s["id"] for s in registry["sources"]]
    reviewed = [r["id"] for r in review["reviews"]]
    pending = review["pending_ids"]
    require(len(ids) == len(set(ids)), "duplicate source IDs")
    require(len(reviewed + pending) == len(set(reviewed + pending)) and set(reviewed + pending) == set(ids), "source review coverage mismatch")
    require(all(s["ingestion"] == "not_started" for s in registry["sources"]), "unexpected ingestion")
    by_id = {s["id"]: s for s in registry["sources"]}
    for r in review["reviews"]:
        require(by_id[r["id"]]["rights_review"] == r["status"], "source rights state mismatch")
    tasks = {t["id"]: t for t in backlog["items"]}
    require(len(tasks) == len(backlog["items"]), "duplicate task")
    require(all(d in tasks for t in tasks.values() for d in t["dependencies"]), "unknown task dependency")
    require(tasks["RC-002"]["status"] == tasks["RC-003"]["status"] == "blocked", "rights hold removed prematurely")
    return {"metadata_check": "PASS", "raw_copy": "BLOCKED", "release": "BLOCKED", "client_verification": "NOT_PERFORMED"}

def main():
    result = validate(*(load(p) for p in ("baseline/r2_manifest.json", "baseline/r2_coverage.json", "sources/registry.json", "sources/rights_review.json", "management/backlog.json")))
    print(json.dumps(result, sort_keys=True))

if __name__ == "__main__":
    main()
