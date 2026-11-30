"""Validate research claims and compare only like-for-like records."""
import json
import re
from collections import defaultdict
from datetime import date
from pathlib import Path
try:
    from tools.field_types import validate_field
except ModuleNotFoundError:
    from field_types import validate_field

ROOT = Path(__file__).resolve().parents[1]
SCHEMA = json.loads((ROOT / "knowledge/contract.json").read_text(encoding="utf-8"))
MAPPING = {
    "publisher_announcement": {"documented", "disputed", "unknown"},
    "published_reference": {"documented", "disputed", "unknown"},
    "inherited": {"inherited", "disputed", "unknown"},
    "client_observation": {"observed", "disputed", "unknown"},
    "reproduced_observation": {"reproduced", "disputed", "unknown"},
    "inference": {"inferred", "disputed", "unknown"},
    "synthetic": {"synthetic"},
}

def require(ok, message):
    if not ok:
        raise ValueError(message)

def valid_date(value):
    try:
        return isinstance(value, str) and date.fromisoformat(value).isoformat() == value
    except ValueError:
        return False

def validate(record, registry, synthetic=False):
    require(isinstance(record, dict) and set(record) == set(SCHEMA["required"]), "claim fields mismatch")
    for key in set(SCHEMA["required"]) - {"value"}:
        require(isinstance(record[key], str) and bool(record[key].strip()), "missing " + key)
    require(record["domain"] in SCHEMA["domains"], "unknown domain")
    require(re.fullmatch(r"[a-z_]+:[a-z0-9_-]+", record["entity_id"]) and record["entity_id"].split(":")[0] == record["domain"], "entity/domain mismatch")
    require(record["evidence_kind"] in MAPPING and record["verification_status"] in MAPPING[record["evidence_kind"]], "unsupported evidence promotion")
    require(valid_date(record["retrieved_at"]), "invalid retrieval date")
    require(record["patch"] == "unknown" or re.fullmatch(r"[0-9]+[.][0-9]+[a-z]?", record["patch"]), "invalid patch")
    require(record["value"] is None if record["verification_status"] == "unknown" else record["value"] is not None, "unknown/value mismatch")
    require(record["evidence_kind"] == "synthetic" if synthetic else record["evidence_kind"] != "synthetic", "synthetic boundary")
    require(record["source_id"] in registry, "unknown source")
    source = registry[record["source_id"]]
    expected = source.get("locator_upstream_overrides", {}).get(record["source_locator"], source["upstream_family"])
    require(record["upstream_identity"] == expected or (expected in {"mixed_upstream", "unresolved"} and record["upstream_identity"] in {"mixed_upstream", "unresolved"}), "upstream mismatch")
    require(record["source_locator"].startswith("https://") or synthetic, "source locator required")
    validate_field(record)
    if record["domain"] == "ranked_stat":
        require(record["field"] == "snapshot" and record["value"] is not None,"ranked metrics require contextual snapshot")
        s=record["value"]
        identity="ranked_stat:"+s["champion_id"].split(":")[1]+"-"+s["rank"]+"-"+s["role"]+"-"+s["snapshot_date"]
        require(record["entity_id"]==identity,"snapshot identity mismatch")
        require(s["snapshot_date"]<=record["retrieved_at"],"future statistics")
        require(record["region"] not in {"global","unspecified","unknown"} and record["mode"]=="ranked","explicit ranked geography required")
    if record["evidence_kind"] in {"client_observation", "reproduced_observation"}:
        raise ValueError("client evidence review workflow not implemented")
    json.dumps(record["value"], allow_nan=False)
    return record

def compare(records):
    groups = defaultdict(list)
    for r in records:
        key = tuple(r[k] for k in ("entity_id", "domain", "field", "unit", "patch", "region", "mode"))
        if r["domain"] == "ranked_stat" and r["field"] == "snapshot":
            key += (r["value"]["window"],)
        groups[key].append(r)
    results = []
    for key, rows in sorted(groups.items()):
        values = []
        for r in rows:
            if r["value"] is not None and r["value"] not in values:
                values.append(r["value"])
        families = {r["upstream_identity"] for r in rows if r["upstream_identity"] not in {"unresolved", "mixed_upstream"}}
        state = "disputed" if len(values) > 1 else "consistent_unverified" if values else "unknown"
        results.append({"scope": list(key), "claim_ids": sorted(r["id"] for r in rows), "known_upstream_families": len(families), "state": state, "canonical_value": None})
    return results

def validate_ledger(ledger, registry):
    records = ledger["records"]
    require(ledger["schema"] == 1 and valid_date(ledger["as_of"]), "invalid ledger metadata")
    require(len({r["id"] for r in records}) == len(records), "duplicate claim ID")
    for r in records:
        validate(r, registry)
        require(r["retrieved_at"] <= ledger["as_of"], "future retrieval")
    return compare(records)

def main():
    registry = {r["id"]: r for r in json.loads((ROOT / "sources/registry.json").read_text(encoding="utf-8"))["sources"]}
    ledger = json.loads((ROOT / "knowledge/research.json").read_text(encoding="utf-8"))
    print(json.dumps({"research_check": "PASS", "groups": validate_ledger(ledger, registry), "canonical_release": "BLOCKED"}, sort_keys=True))

if __name__ == "__main__":
    main()
